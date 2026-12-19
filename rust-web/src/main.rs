mod audio;
mod components;
mod data;
mod icons;
mod mcp;
mod nav;
mod scene;
mod views;

use leptos::prelude::*;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::JsCast;

use crate::audio::{play_sound, SoundEffect};
use crate::components::{
    ApprovalModal, CommandPalette, McpConnectModal, McpStatusPill, MobileTabBar, NavSidebar,
    ToastHost, ToastItem, ToastTone,
};
use crate::data::{
    initial_actions, initial_audit_logs, initial_decisions, initial_graph_edges,
    initial_graph_nodes, initial_risks, initial_services, AuditEntry, RecommendedAction, ScreenId,
};
use crate::icons::{IconKind, LineIcon};
use crate::mcp::{execute_remote_action, fetch_snapshot, load_saved_url, save_url, McpStatus};
use crate::nav::{current_route, push_route_url, transition_view, Route};
use crate::views::cockpit::CockpitView;
use crate::views::landing::LandingPage;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum ThemePref {
    System,
    Light,
    Dark,
}

fn load_storage_bool(key: &str, default: bool) -> bool {
    web_sys::window()
        .and_then(|w| w.local_storage().ok().flatten())
        .and_then(|s| s.get_item(key).ok().flatten())
        .map(|v| match v.as_str() {
            "true" | "1" => true,
            "false" | "0" => false,
            _ => default,
        })
        .unwrap_or(default)
}

fn save_storage_str(key: &str, val: &str) {
    if let Some(storage) = web_sys::window().and_then(|w| w.local_storage().ok().flatten()) {
        let _ = storage.set_item(key, val);
    }
}

fn initial_theme_pref() -> ThemePref {
    web_sys::window()
        .and_then(|w| w.local_storage().ok().flatten())
        .and_then(|s| s.get_item("sentinel_theme").ok().flatten())
        .map(|v| match v.as_str() {
            "light" => ThemePref::Light,
            "dark" => ThemePref::Dark,
            _ => ThemePref::System,
        })
        .unwrap_or(ThemePref::System)
}

fn system_prefers_light() -> bool {
    web_sys::window()
        .and_then(|w| w.match_media("(prefers-color-scheme: light)").ok().flatten())
        .map(|mq| mq.matches())
        .unwrap_or(false)
}

fn sync_theme_color_meta(is_light: bool) {
    let Some(doc) = web_sys::window().and_then(|w| w.document()) else {
        return;
    };
    let color = if is_light { "#ffffff" } else { "#0b0b0d" };
    if let Ok(nodes) = doc.query_selector_all("meta[name=\"theme-color\"]") {
        for i in 0..nodes.length() {
            if let Some(el) = nodes.item(i).and_then(|n| n.dyn_into::<web_sys::Element>().ok()) {
                let _ = el.set_attribute("content", color);
            }
        }
    }
}

#[component]
fn App() -> impl IntoView {
    let initial = current_route();
    let (show_landing, set_show_landing) = signal(matches!(initial, Route::Landing));
    let (active_screen, set_active_screen) = signal(match initial {
        Route::Cockpit(s) => s,
        Route::Landing => ScreenId::Overview,
    });
    let (sidebar_collapsed, set_sidebar_collapsed) =
        signal(load_storage_bool("sentinel_sidebar_collapsed", false));
    let (sound_enabled, set_sound_enabled) = signal(load_storage_bool("sentinel_sound", true));
    let (sandbox_mode, set_sandbox_mode) = signal(load_storage_bool("sentinel_sandbox", true));
    let (cmd_open, set_cmd_open) = signal(false);

    // Theme preference: System | Light | Dark with live OS color-scheme sync
    let (theme_pref, set_theme_pref) = signal(initial_theme_pref());
    let (sys_light, set_sys_light) = signal(system_prefers_light());
    let is_light = Signal::derive(move || match theme_pref.get() {
        ThemePref::System => sys_light.get(),
        ThemePref::Light => true,
        ThemePref::Dark => false,
    });

    // Listen to OS prefers-color-scheme changes for ThemePref::System
    Effect::new(move |_| {
        let Some(win) = web_sys::window() else {
            return;
        };
        let Ok(Some(mq)) = win.match_media("(prefers-color-scheme: light)") else {
            return;
        };
        let cb = Closure::<dyn FnMut(web_sys::Event)>::new(move |_ev: web_sys::Event| {
            let _ = set_sys_light.try_set(system_prefers_light());
        });
        let _ = mq.add_event_listener_with_callback("change", cb.as_ref().unchecked_ref());
        cb.forget();
    });

    Effect::new(move |_| {
        let pref = theme_pref.get();
        let light = is_light.get();
        let pref_str = match pref {
            ThemePref::System => "system",
            ThemePref::Light => "light",
            ThemePref::Dark => "dark",
        };
        if let Some(doc) = web_sys::window().and_then(|w| w.document()) {
            if let Some(el) = doc.document_element() {
                match pref {
                    ThemePref::System => {
                        let _ = el.remove_attribute("data-theme");
                    }
                    ThemePref::Light => {
                        let _ = el.set_attribute("data-theme", "light");
                    }
                    ThemePref::Dark => {
                        let _ = el.set_attribute("data-theme", "dark");
                    }
                }
            }
        }
        save_storage_str("sentinel_theme", pref_str);
        sync_theme_color_meta(light);
    });

    Effect::new(move |_| {
        save_storage_str("sentinel_sound", if sound_enabled.get() { "true" } else { "false" });
    });
    Effect::new(move |_| {
        save_storage_str("sentinel_sandbox", if sandbox_mode.get() { "true" } else { "false" });
    });
    Effect::new(move |_| {
        save_storage_str(
            "sentinel_sidebar_collapsed",
            if sidebar_collapsed.get() { "true" } else { "false" },
        );
    });

    // Live region route announcer + Toast stack
    let (live_announce, set_live_announce) = signal(String::new());
    Effect::new(move |_| {
        let msg = if show_landing.get() {
            "Navigated to Landing".to_string()
        } else {
            format!("Navigated to {}", active_screen.get().title())
        };
        set_live_announce.set(msg);
    });

    let (toasts, set_toasts) = signal(Vec::<ToastItem>::new());
    let toast_seq = StoredValue::new(0u64);
    let push_toast = Callback::new(move |(tone, message): (ToastTone, String)| {
        let id = toast_seq.get_value().wrapping_add(1);
        toast_seq.set_value(id);
        set_toasts.update(|list| {
            list.push(ToastItem { id, tone, message });
            if list.len() > 3 {
                list.remove(0);
            }
        });
        if let Some(win) = web_sys::window() {
            let cb = Closure::once(move || {
                let _ = set_toasts.try_update(|list| list.retain(|t| t.id != id));
            });
            let _ = win.set_timeout_with_callback_and_timeout_and_arguments_0(
                cb.as_ref().unchecked_ref(),
                3200,
            );
            cb.forget();
        }
    });

    // MCP connection state (URL saved in localStorage; Bearer token kept in session memory only)
    let (mcp_modal_open, set_mcp_modal_open) = signal(false);
    let (mcp_url, set_mcp_url) = signal(load_saved_url());
    let (mcp_token, set_mcp_token) = signal(String::new());
    let (mcp_status, set_mcp_status) = signal(McpStatus::Disconnected);
    let (mcp_hydrated, set_mcp_hydrated) = signal(false);
    let mcp_req_seq = StoredValue::new(0u64);

    // Dynamic domain dataset (hydrates from MCP server when connected; defaults to demo benchmark)
    let (release_name, set_release_name) = signal("2.8.0".to_string());
    let (base_score, set_base_score) = signal(61i32);
    let (risks, set_risks) = signal(initial_risks());
    let (nodes, set_nodes) = signal(initial_graph_nodes());
    let (edges, set_edges) = signal(initial_graph_edges());
    let (decisions, set_decisions) = signal(initial_decisions());
    let (services, set_services) = signal(initial_services());
    let (actions, set_actions) = signal(initial_actions());
    let (selected_risk_id, set_selected_risk_id) = signal("r1".to_string());
    let (completed_action_ids, set_completed_action_ids) = signal(Vec::<String>::new());
    let (what_if_ids, set_what_if_ids) = signal(Vec::<String>::new());
    let (cab_signed, set_cab_signed) = signal(false);
    let (audit_logs, set_audit_logs) = signal(initial_audit_logs());
    let (pending_modal_action, set_pending_modal_action) =
        signal::<Option<RecommendedAction>>(None);

    let scroll_ref = NodeRef::<leptos::html::Main>::new();

    // Browser Back/Forward sync
    Effect::new(move |_| {
        let Some(win) = web_sys::window() else {
            return;
        };
        let cb = Closure::<dyn Fn(web_sys::PopStateEvent)>::new(move |_ev: web_sys::PopStateEvent| {
            let route = current_route();
            transition_view("backward", move || match route {
                Route::Landing => set_show_landing.set(true),
                Route::Cockpit(screen) => {
                    set_active_screen.set(screen);
                    set_show_landing.set(false);
                }
            });
        });
        let _ = win.add_event_listener_with_callback("popstate", cb.as_ref().unchecked_ref());
        cb.forget();
    });

    // Global keyboard shortcuts (strictly ignores form controls, modifiers, and open modals)
    Effect::new(move |_| {
        let Some(win) = web_sys::window() else {
            return;
        };
        let cb = Closure::<dyn Fn(web_sys::KeyboardEvent)>::new(move |ev: web_sys::KeyboardEvent| {
            if (ev.meta_key() || ev.ctrl_key()) && ev.key().eq_ignore_ascii_case("k") {
                ev.prevent_default();
                set_cmd_open.update(|o| *o = !*o);
                return;
            }
            if ev.key() == "Escape" {
                if mcp_modal_open.get_untracked() {
                    set_mcp_modal_open.set(false);
                    return;
                }
                if cmd_open.get_untracked() {
                    set_cmd_open.set(false);
                    return;
                }
                if pending_modal_action.get_untracked().is_some() {
                    set_pending_modal_action.set(None);
                    return;
                }
                return;
            }
            // Ignore single-key shortcuts when modifiers are held
            if ev.meta_key() || ev.ctrl_key() || ev.alt_key() {
                return;
            }
            // Ignore when any modal dialog is open
            if let Some(doc) = web_sys::window().and_then(|w| w.document()) {
                if doc.query_selector("[aria-modal=\"true\"]").ok().flatten().is_some() {
                    return;
                }
            }
            // Ignore when typing inside inputs, textareas, selects, or contenteditable
            if let Some(el) = ev.target().and_then(|t| t.dyn_into::<web_sys::Element>().ok()) {
                let tag = el.tag_name();
                if tag == "INPUT" || tag == "TEXTAREA" || tag == "SELECT" {
                    return;
                }
                if el
                    .dyn_ref::<web_sys::HtmlElement>()
                    .is_some_and(|h| h.is_content_editable())
                {
                    return;
                }
            }
            if ev.key() == "/" {
                ev.prevent_default();
                set_cmd_open.set(true);
                return;
            }
            let target_route = match ev.key().as_str() {
                "0" => Some(Route::Landing),
                "1" => Some(Route::Cockpit(ScreenId::Overview)),
                "2" => Some(Route::Cockpit(ScreenId::Risks)),
                "3" => Some(Route::Cockpit(ScreenId::Graph)),
                "4" => Some(Route::Cockpit(ScreenId::Readiness)),
                "5" => Some(Route::Cockpit(ScreenId::Investigator)),
                "6" => Some(Route::Cockpit(ScreenId::Decisions)),
                "7" => Some(Route::Cockpit(ScreenId::Actions)),
                "8" => Some(Route::Cockpit(ScreenId::Settings)),
                _ => None,
            };
            if let Some(route) = target_route {
                push_route_url(route);
                transition_view("forward", move || match route {
                    Route::Landing => set_show_landing.set(true),
                    Route::Cockpit(s) => {
                        set_active_screen.set(s);
                        set_show_landing.set(false);
                    }
                });
            }
        });
        let _ = win.add_event_listener_with_callback("keydown", cb.as_ref().unchecked_ref());
        cb.forget();
    });

    let on_connect_mcp = Callback::new(move |_: ()| {
        let url_val = mcp_url.get_untracked();
        let token_val = mcp_token.get_untracked();
        let next_seq = mcp_req_seq.get_value().wrapping_add(1);
        mcp_req_seq.set_value(next_seq);
        set_mcp_status.set(McpStatus::Connecting);
        wasm_bindgen_futures::spawn_local(async move {
            match fetch_snapshot(&url_val, &token_val).await {
                Ok(snap) => {
                    if mcp_req_seq.get_value() != next_seq {
                        return;
                    }
                    save_url(&url_val);
                    let first_risk_id = snap.risks.first().map(|r| r.id.clone()).unwrap_or_default();
                    let rel = if snap.release_name.trim().is_empty() {
                        "Live".to_string()
                    } else {
                        snap.release_name
                    };
                    set_release_name.set(rel.clone());
                    set_base_score.set(snap.base_score);
                    set_risks.set(snap.risks);
                    set_nodes.set(snap.nodes);
                    set_edges.set(snap.edges);
                    set_decisions.set(snap.decisions);
                    set_services.set(snap.services);
                    set_actions.set(snap.actions);
                    set_audit_logs.set(snap.audit_logs);
                    set_selected_risk_id.set(first_risk_id);
                    set_completed_action_ids.set(Vec::new());
                    set_what_if_ids.set(Vec::new());
                    set_cab_signed.set(false);
                    set_mcp_hydrated.set(true);
                    set_mcp_status.set(McpStatus::Connected {
                        mode: snap.mode,
                        site_url: snap.site_url,
                        latency_ms: snap.latency_ms,
                        release: rel.clone(),
                    });
                    play_sound(SoundEffect::Success, sound_enabled.get_untracked());
                    push_toast.run((ToastTone::Success, format!("MCP synced · Release {}", rel)));
                }
                Err(msg) => {
                    if mcp_req_seq.get_value() != next_seq {
                        return;
                    }
                    set_mcp_status.set(McpStatus::Error(msg.clone()));
                    push_toast.run((ToastTone::Error, msg));
                }
            }
        });
    });

    let on_disconnect_mcp = Callback::new(move |_: ()| {
        let next_seq = mcp_req_seq.get_value().wrapping_add(1);
        mcp_req_seq.set_value(next_seq);
        set_mcp_hydrated.set(false);
        set_mcp_status.set(McpStatus::Disconnected);
        set_release_name.set("2.8.0".to_string());
        set_base_score.set(61);
        set_risks.set(initial_risks());
        set_nodes.set(initial_graph_nodes());
        set_edges.set(initial_graph_edges());
        set_decisions.set(initial_decisions());
        set_services.set(initial_services());
        set_actions.set(initial_actions());
        set_audit_logs.set(initial_audit_logs());
        set_selected_risk_id.set("r1".to_string());
        set_completed_action_ids.set(Vec::new());
        set_what_if_ids.set(Vec::new());
        set_cab_signed.set(false);
        push_toast.run((ToastTone::Info, "Disconnected · reverted to demo dataset".to_string()));
    });

    let go_landing = Callback::new(move |_: ()| {
        push_route_url(Route::Landing);
        transition_view("backward", move || {
            set_show_landing.set(true);
        });
        if let Some(win) = web_sys::window() {
            win.scroll_to_with_x_and_y(0.0, 0.0);
        }
    });

    let go_cockpit = Callback::new(move |screen: ScreenId| {
        push_route_url(Route::Cockpit(screen));
        transition_view("forward", move || {
            set_active_screen.set(screen);
            set_show_landing.set(false);
        });
        if let Some(el) = scroll_ref.get() {
            el.set_scroll_top(0);
        }
    });

    let on_select_risk = Callback::new(move |rid: String| {
        set_selected_risk_id.set(rid);
        go_cockpit.run(ScreenId::Risks);
    });

    let on_trace_risk = Callback::new(move |rid: String| {
        set_selected_risk_id.set(rid);
        go_cockpit.run(ScreenId::Investigator);
    });

    let on_toggle_theme = Callback::new(move |_: ()| {
        let next = if is_light.get_untracked() {
            ThemePref::Dark
        } else {
            ThemePref::Light
        };
        set_theme_pref.set(next);
        play_sound(SoundEffect::Toggle, sound_enabled.get_untracked());
    });

    let on_toggle_sound = Callback::new(move |_: ()| {
        let next = !sound_enabled.get_untracked();
        set_sound_enabled.set(next);
        play_sound(SoundEffect::Toggle, next);
    });

    let pending_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        actions.get().iter().filter(|a| !done.contains(&a.id)).count()
    });

    let readiness_score = Signal::derive(move || {
        let done = completed_action_ids.get();
        let extra: i32 = actions
            .get()
            .iter()
            .filter(|a| done.contains(&a.id))
            .map(|a| a.points)
            .sum();
        (base_score.get() + extra).clamp(0, 100)
    });

    let projected_score = Signal::derive(move || {
        let done = completed_action_ids.get();
        let sim = what_if_ids.get();
        let mut score = readiness_score.get();
        for act in actions.get() {
            if !done.contains(&act.id) && sim.contains(&act.risk_id) {
                score += act.points;
            }
        }
        score.clamp(0, 100)
    });

    // Fix: preserve McpStatus::Connected metadata on per-action error; roll back & toast cleanly.
    let on_confirm_action = Callback::new(move |act: RecommendedAction| {
        play_sound(SoundEffect::Success, sound_enabled.get());
        let is_connected = matches!(mcp_status.get_untracked(), McpStatus::Connected { .. });
        let url_val = mcp_url.get_untracked();
        let token_val = mcp_token.get_untracked();
        let act_id = act.id.clone();
        let act_target = act.target.clone();
        let act_title = act.title.clone();

        set_completed_action_ids.update(|list| {
            if !list.contains(&act_id) {
                list.push(act_id.clone());
            }
        });
        set_pending_modal_action.set(None);

        if is_connected {
            let act_id_rollback = act_id.clone();
            let act_title_err = act_title.clone();
            let act_target_err = act_target.clone();
            let act_title_ok = act_title.clone();
            wasm_bindgen_futures::spawn_local(async move {
                match execute_remote_action(&url_val, &token_val, &act_id, &act_target, &act_title)
                    .await
                {
                    Ok(entry) => {
                        set_audit_logs.update(|logs| logs.insert(0, entry));
                        push_toast.run((ToastTone::Success, format!("Executed: {}", act_title_ok)));
                    }
                    Err(err) => {
                        set_completed_action_ids.update(|list| {
                            list.retain(|id| id != &act_id_rollback);
                        });
                        set_audit_logs.update(|logs| {
                            let next_id = logs.iter().map(|l| l.id).max().unwrap_or(0) + 1;
                            logs.insert(
                                0,
                                AuditEntry {
                                    id: next_id,
                                    timestamp: "Now".into(),
                                    action: format!("{} ({})", act_title_err, err),
                                    target: act_target_err,
                                    outcome: "Failed".into(),
                                },
                            );
                        });
                        push_toast.run((ToastTone::Error, format!("Action failed: {}", err)));
                    }
                }
            });
        } else {
            let mode_lbl = if sandbox_mode.get() { "Dry-run" } else { "Local" };
            set_audit_logs.update(|logs| {
                let next_id = logs.iter().map(|l| l.id).max().unwrap_or(0) + 1;
                logs.insert(
                    0,
                    AuditEntry {
                        id: next_id,
                        timestamp: "Now".into(),
                        action: act_title.clone(),
                        target: act_target,
                        outcome: mode_lbl.into(),
                    },
                );
            });
            push_toast.run((ToastTone::Success, format!("{}: {}", mode_lbl, act_title)));
        }
    });

    // Fix: execute remote MCP actions sequentially when connected; roll back only failed IDs.
    let on_run_all = Callback::new(move |_: ()| {
        let all = actions.get();
        let already = completed_action_ids.get();
        let pending: Vec<RecommendedAction> = all
            .into_iter()
            .filter(|a| !already.contains(&a.id))
            .collect();
        if pending.is_empty() {
            return;
        }
        let is_connected = matches!(mcp_status.get_untracked(), McpStatus::Connected { .. });
        let url_val = mcp_url.get_untracked();
        let token_val = mcp_token.get_untracked();

        set_completed_action_ids.update(|list| {
            for act in &pending {
                if !list.contains(&act.id) {
                    list.push(act.id.clone());
                }
            }
        });

        if is_connected {
            let total = pending.len();
            wasm_bindgen_futures::spawn_local(async move {
                let mut ok_count = 0usize;
                let mut fail_count = 0usize;
                for act in pending {
                    match execute_remote_action(
                        &url_val,
                        &token_val,
                        &act.id,
                        &act.target,
                        &act.title,
                    )
                    .await
                    {
                        Ok(entry) => {
                            ok_count += 1;
                            set_audit_logs.update(|logs| logs.insert(0, entry));
                        }
                        Err(err) => {
                            fail_count += 1;
                            let fail_id = act.id.clone();
                            set_completed_action_ids.update(|list| {
                                list.retain(|id| id != &fail_id);
                            });
                            set_audit_logs.update(|logs| {
                                let next_id = logs.iter().map(|l| l.id).max().unwrap_or(0) + 1;
                                logs.insert(
                                    0,
                                    AuditEntry {
                                        id: next_id,
                                        timestamp: "Now".into(),
                                        action: format!("{} ({})", act.title, err),
                                        target: act.target,
                                        outcome: "Failed".into(),
                                    },
                                );
                            });
                        }
                    }
                }
                if fail_count == 0 {
                    push_toast.run((
                        ToastTone::Success,
                        format!("Executed {}/{} MCP actions", ok_count, total),
                    ));
                } else {
                    push_toast.run((
                        ToastTone::Error,
                        format!("{} succeeded, {} failed (rolled back)", ok_count, fail_count),
                    ));
                }
            });
        } else {
            let count = pending.len();
            let outcome = if sandbox_mode.get() { "Dry-run" } else { "Local" };
            set_audit_logs.update(|logs| {
                for act in pending {
                    let next_id = logs.iter().map(|l| l.id).max().unwrap_or(0) + 1;
                    logs.insert(
                        0,
                        AuditEntry {
                            id: next_id,
                            timestamp: "Now".into(),
                            action: act.title,
                            target: act.target,
                            outcome: outcome.into(),
                        },
                    );
                }
            });
            push_toast.run((ToastTone::Success, format!("{} actions queued ({})", count, outcome)));
        }
    });

    let on_reset = Callback::new(move |_: ()| {
        let is_connected = matches!(mcp_status.get_untracked(), McpStatus::Connected { .. });
        set_completed_action_ids.set(Vec::new());
        set_what_if_ids.set(Vec::new());
        set_cab_signed.set(false);
        if is_connected {
            push_toast.run((
                ToastTone::Info,
                "Local simulation reset — remote records unchanged".to_string(),
            ));
        } else {
            set_audit_logs.set(initial_audit_logs());
            push_toast.run((ToastTone::Info, "Simulation state reset".to_string()));
        }
    });

    let open_mcp_cb = Callback::new(move |_| set_mcp_modal_open.set(true));

    view! {
        <>
            <a href="#main-content" class="skip-link">"Skip to content"</a>
            <div class="sr-only" aria-live="polite" aria-atomic="true">
                {move || live_announce.get()}
            </div>

            <Show
                when=move || !show_landing.get()
                fallback=move || {
                    view! {
                        <LandingPage
                            release_name=release_name
                            base_score=base_score
                            risks=risks
                            nodes=nodes
                            edges=edges
                            decisions=decisions
                            actions=actions
                            mcp_status=mcp_status
                            on_open_mcp=open_mcp_cb
                            on_enter_cockpit=go_cockpit
                            on_select_risk=on_select_risk
                            on_trace_risk=on_trace_risk
                            on_request_approve=Callback::new(move |act| set_pending_modal_action.set(Some(act)))
                            on_open_cmd=Callback::new(move |_| set_cmd_open.set(true))
                            what_if_ids=what_if_ids
                            set_what_if_ids=set_what_if_ids
                            completed_action_ids=completed_action_ids
                            projected_score=projected_score
                            sound_enabled=sound_enabled
                            on_toggle_sound=on_toggle_sound
                            is_light=is_light
                            on_toggle_theme=on_toggle_theme
                            on_reset=on_reset
                        />
                    }
                }
            >
                <div class="shell">
                    <NavSidebar
                        active=active_screen
                        on_select=go_cockpit
                        collapsed=sidebar_collapsed
                        set_collapsed=set_sidebar_collapsed
                        sound_enabled=sound_enabled
                        pending_count=pending_count
                        on_go_landing=go_landing
                    />

                    <div class="main-col">
                        <header class="toolbar apple-glass-bar">
                            <h1>{move || active_screen.get().title()}</h1>

                            <div class="toolbar-actions">
                                <McpStatusPill status=mcp_status on_click=open_mcp_cb />
                                <button
                                    type="button"
                                    class="icon-btn"
                                    title="Toggle white/dark theme"
                                    aria-label="Toggle theme"
                                    on:click=move |_| on_toggle_theme.run(())
                                >
                                    <Show
                                        when=move || is_light.get()
                                        fallback=|| view! { <LineIcon kind=IconKind::Sun /> }
                                    >
                                        <LineIcon kind=IconKind::Moon />
                                    </Show>
                                </button>
                                <button
                                    type="button"
                                    class="icon-btn"
                                    title="Command palette (⌘K)"
                                    aria-label="Open command palette"
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Click, sound_enabled.get());
                                        set_cmd_open.set(true);
                                    }
                                >
                                    <LineIcon kind=IconKind::Search />
                                </button>
                                <div class="apple-segmented" role="group" aria-label="Surface mode">
                                    <button
                                        type="button"
                                        aria-pressed="false"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            go_landing.run(());
                                        }
                                    >
                                        "Overview"
                                    </button>
                                    <button type="button" aria-pressed="true">"Cockpit"</button>
                                </div>
                                <span class="badge badge-blue tabular toolbar-score">
                                    {move || format!("{}%", readiness_score.get())}
                                </span>
                            </div>
                        </header>

                        <main id="main-content" tabindex="-1" class="content-scroll" node_ref=scroll_ref>
                            <div class="container">
                                <CockpitView
                                    release_name=release_name
                                    screen=active_screen
                                    on_select_screen=go_cockpit
                                    on_trace_risk=on_trace_risk
                                    risks=risks
                                    nodes=nodes
                                    edges=edges
                                    decisions=decisions
                                    services=services
                                    selected_risk_id=selected_risk_id
                                    set_selected_risk_id=set_selected_risk_id
                                    actions=actions
                                    completed_action_ids=completed_action_ids
                                    what_if_ids=what_if_ids
                                    set_what_if_ids=set_what_if_ids
                                    cab_signed=cab_signed
                                    set_cab_signed=set_cab_signed
                                    audit_logs=audit_logs
                                    readiness_score=readiness_score
                                    projected_score=projected_score
                                    sound_enabled=sound_enabled
                                    set_sound_enabled=set_sound_enabled
                                    sandbox_mode=sandbox_mode
                                    set_sandbox_mode=set_sandbox_mode
                                    theme_pref=theme_pref
                                    set_theme_pref=set_theme_pref
                                    mcp_status=mcp_status
                                    on_open_mcp=open_mcp_cb
                                    on_request_approve=Callback::new(move |act| set_pending_modal_action.set(Some(act)))
                                    on_run_all=on_run_all
                                    on_reset=on_reset
                                    on_toast=push_toast
                                />
                            </div>
                        </main>
                    </div>

                    <MobileTabBar
                        active=active_screen
                        pending_count=pending_count
                        on_select=go_cockpit
                        on_go_landing=go_landing
                        sound_enabled=sound_enabled
                    />
                </div>
            </Show>

            <ApprovalModal
                action=pending_modal_action.into()
                mcp_status=mcp_status
                sandbox_mode=sandbox_mode
                on_toast=push_toast
                on_close=Callback::new(move |_| set_pending_modal_action.set(None))
                on_confirm=on_confirm_action
            />

            <McpConnectModal
                open=mcp_modal_open
                set_open=set_mcp_modal_open
                url=mcp_url
                set_url=set_mcp_url
                token=mcp_token
                set_token=set_mcp_token
                status=mcp_status
                hydrated=mcp_hydrated
                sound_enabled=sound_enabled
                on_toast=push_toast
                on_connect=on_connect_mcp
                on_disconnect=on_disconnect_mcp
            />

            <CommandPalette
                open=cmd_open
                set_open=set_cmd_open
                risks=risks
                actions=actions
                completed_action_ids=completed_action_ids
                sound_enabled=sound_enabled
                is_light=is_light
                on_go_landing=go_landing
                on_select_screen=go_cockpit
                on_select_risk=Callback::new(move |rid| set_selected_risk_id.set(rid))
                on_request_approve=Callback::new(move |act| set_pending_modal_action.set(Some(act)))
                on_open_mcp=open_mcp_cb
                on_toggle_theme=on_toggle_theme
                on_toggle_sound=on_toggle_sound
                on_reset=on_reset
            />

            <ToastHost toasts=toasts />
        </>
    }
}

fn main() {
    console_error_panic_hook::set_once();
    leptos::mount::mount_to_body(App);
}
