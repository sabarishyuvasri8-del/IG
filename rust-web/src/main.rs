mod audio;
mod components;
mod data;
mod icons;
mod nav;
mod views;

use leptos::prelude::*;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::JsCast;

use crate::audio::{play_sound, SoundEffect};
use crate::components::{ApprovalModal, CommandPalette, MobileTabBar, NavSidebar};
use crate::data::{
    initial_actions, initial_audit_logs, initial_risks, AuditEntry, RecommendedAction, ScreenId,
};
use crate::icons::{IconKind, LineIcon};
use crate::nav::{current_route, push_route_url, transition_view, Route};
use crate::views::cockpit::CockpitView;
use crate::views::landing::LandingPage;

#[component]
fn App() -> impl IntoView {
    let initial = current_route();
    let (show_landing, set_show_landing) = signal(matches!(initial, Route::Landing));
    let (active_screen, set_active_screen) = signal(match initial {
        Route::Cockpit(s) => s,
        Route::Landing => ScreenId::Overview,
    });
    let (sidebar_collapsed, set_sidebar_collapsed) = signal(false);
    let (sound_enabled, set_sound_enabled) = signal(true);
    let (sandbox_mode, set_sandbox_mode) = signal(true);
    let (cmd_open, set_cmd_open) = signal(false);

    let (risks, _set_risks) = signal(initial_risks());
    let (selected_risk_id, set_selected_risk_id) = signal("r1".to_string());
    let (actions, _set_actions) = signal(initial_actions());
    let (completed_action_ids, set_completed_action_ids) = signal(Vec::<String>::new());
    let (what_if_ids, set_what_if_ids) = signal(Vec::<String>::new());
    let (cab_signed, set_cab_signed) = signal(false);
    let (audit_logs, set_audit_logs) = signal(initial_audit_logs());
    let (pending_modal_action, set_pending_modal_action) = signal::<Option<RecommendedAction>>(None);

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

    // Global keyboard shortcuts (Cmd/Ctrl+K or / -> Command Palette, 0..8 -> Routes, Esc -> Close)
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
                if cmd_open.get_untracked() {
                    set_cmd_open.set(false);
                    return;
                }
                if pending_modal_action.get_untracked().is_some() {
                    set_pending_modal_action.set(None);
                    return;
                }
            }
            if let Some(el) = ev.target().and_then(|t| t.dyn_into::<web_sys::Element>().ok()) {
                let tag = el.tag_name();
                if tag == "INPUT" || tag == "TEXTAREA" {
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

    let pending_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        actions.get().iter().filter(|a| !done.contains(&a.id.to_string())).count()
    });

    let readiness_score = Signal::derive(move || {
        let done = completed_action_ids.get();
        let extra: i32 = actions
            .get()
            .iter()
            .filter(|a| done.contains(&a.id.to_string()))
            .map(|a| a.points)
            .sum();
        (61 + extra).clamp(0, 100)
    });

    let projected_score = Signal::derive(move || {
        let done = completed_action_ids.get();
        let sim = what_if_ids.get();
        let mut score = readiness_score.get();
        for act in actions.get() {
            if !done.contains(&act.id.to_string()) && sim.contains(&act.risk_id.to_string()) {
                score += act.points;
            }
        }
        score.clamp(0, 100)
    });

    let on_confirm_action = Callback::new(move |act: RecommendedAction| {
        play_sound(SoundEffect::Success, sound_enabled.get());
        set_completed_action_ids.update(|list| {
            let id = act.id.to_string();
            if !list.contains(&id) {
                list.push(id);
            }
        });
        set_audit_logs.update(|logs| {
            let next_id = logs.iter().map(|l| l.id).max().unwrap_or(0) + 1;
            logs.insert(
                0,
                AuditEntry {
                    id: next_id,
                    timestamp: "Now",
                    action: act.title.to_string(),
                    target: act.target.to_string(),
                    outcome: if sandbox_mode.get() { "Dry-run" } else { "Live" },
                },
            );
        });
        set_pending_modal_action.set(None);
    });

    let on_run_all = Callback::new(move |_: ()| {
        let all = actions.get();
        let already = completed_action_ids.get();
        let pending: Vec<RecommendedAction> = all
            .into_iter()
            .filter(|a| !already.contains(&a.id.to_string()))
            .collect();
        if pending.is_empty() {
            return;
        }
        set_completed_action_ids.update(|list| {
            for act in &pending {
                let id = act.id.to_string();
                if !list.contains(&id) {
                    list.push(id);
                }
            }
        });
        set_audit_logs.update(|logs| {
            for act in pending {
                let next_id = logs.iter().map(|l| l.id).max().unwrap_or(0) + 1;
                logs.insert(
                    0,
                    AuditEntry {
                        id: next_id,
                        timestamp: "Now",
                        action: act.title.to_string(),
                        target: act.target.to_string(),
                        outcome: if sandbox_mode.get() { "Dry-run" } else { "Live" },
                    },
                );
            }
        });
    });

    let on_reset = Callback::new(move |_: ()| {
        set_completed_action_ids.set(Vec::new());
        set_what_if_ids.set(Vec::new());
        set_cab_signed.set(false);
        set_audit_logs.set(initial_audit_logs());
    });

    view! {
        <>
            <Show
                when=move || !show_landing.get()
                fallback=move || {
                    view! {
                        <LandingPage
                            risks=risks
                            actions=actions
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
                            set_sound_enabled=set_sound_enabled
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
                            <h1 style="margin:0;font-size:16px;font-weight:600;letter-spacing:-0.01em;">
                                {move || active_screen.get().title()}
                            </h1>

                            <div style="display:flex;align-items:center;gap:8px;">
                                <button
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
                                        aria-pressed="false"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            go_landing.run(());
                                        }
                                    >
                                        "Overview"
                                    </button>
                                    <button aria-pressed="true">"Cockpit"</button>
                                </div>
                                <span class="badge badge-blue tabular">
                                    {move || format!("{}%", readiness_score.get())}
                                </span>
                            </div>
                        </header>

                        <main class="content-scroll" node_ref=scroll_ref>
                            <div class="container">
                                <CockpitView
                                    screen=active_screen
                                    on_select_screen=go_cockpit
                                    on_trace_risk=on_trace_risk
                                    risks=risks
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
                                    on_request_approve=Callback::new(move |act| set_pending_modal_action.set(Some(act)))
                                    on_run_all=on_run_all
                                    on_reset=on_reset
                                />
                            </div>
                        </main>
                    </div>

                    <MobileTabBar
                        active=active_screen
                        on_select=go_cockpit
                        on_go_landing=go_landing
                        sound_enabled=sound_enabled
                    />
                </div>
            </Show>

            <ApprovalModal
                action=pending_modal_action.into()
                on_close=Callback::new(move |_| set_pending_modal_action.set(None))
                on_confirm=on_confirm_action
            />

            <CommandPalette
                open=cmd_open
                set_open=set_cmd_open
                risks=risks
                actions=actions
                completed_action_ids=completed_action_ids
                sound_enabled=sound_enabled
                on_go_landing=go_landing
                on_select_screen=go_cockpit
                on_select_risk=Callback::new(move |rid| set_selected_risk_id.set(rid))
                on_request_approve=Callback::new(move |act| set_pending_modal_action.set(Some(act)))
                on_reset=on_reset
            />
        </>
    }
}

fn main() {
    console_error_panic_hook::set_once();
    leptos::mount::mount_to_body(App);
}
