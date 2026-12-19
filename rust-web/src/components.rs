use leptos::prelude::*;
use wasm_bindgen::JsCast;

use crate::audio::{play_sound, SoundEffect};
use crate::data::{RecommendedAction, RiskItem, ScreenId, Severity};
use crate::icons::{IconKind, LineIcon};
use crate::mcp::McpStatus;

#[component]
pub fn ReadinessGauge(score: Signal<i32>) -> impl IntoView {
    let (display_score, set_display_score) = signal(score.get_untracked().clamp(0, 100));
    let timers = StoredValue::new(Vec::<i32>::new());

    let clear_timers = move || {
        if let Some(win) = web_sys::window() {
            timers.update_value(|ids| {
                for id in ids.drain(..) {
                    win.clear_timeout_with_handle(id);
                }
            });
        }
    };

    on_cleanup(clear_timers);

    Effect::new(move |_| {
        let target = score.get().clamp(0, 100);
        clear_timers();
        let start = display_score.get_untracked();
        if start == target {
            return;
        }
        let Some(win) = web_sys::window() else {
            let _ = set_display_score.try_set(target);
            return;
        };
        let step_count = 10;
        let mut scheduled = Vec::with_capacity(step_count as usize);
        for step in 1..=step_count {
            let progress = step as f64 / step_count as f64;
            let eased = 1.0 - (1.0 - progress).powi(3);
            let val = (start as f64 + (target - start) as f64 * eased).round() as i32;
            let cb = wasm_bindgen::closure::Closure::once(move || {
                let _ = set_display_score.try_set(val);
            });
            if let Ok(id) = win.set_timeout_with_callback_and_timeout_and_arguments_0(
                cb.as_ref().unchecked_ref(),
                step * 22,
            ) {
                scheduled.push(id);
            }
            cb.forget();
        }
        timers.set_value(scheduled);
    });

    let clamped = move || score.get().clamp(0, 100);
    let color = move || {
        let s = clamped();
        if s >= 85 {
            "var(--green)"
        } else if s >= 70 {
            "var(--orange)"
        } else {
            "var(--red)"
        }
    };
    let status_text = move || {
        let s = clamped();
        if s >= 85 {
            "Pass"
        } else if s >= 70 {
            "Conditional"
        } else {
            "Hold"
        }
    };
    let dot_badge = move || {
        let s = clamped();
        if s >= 85 {
            "badge badge-green"
        } else if s >= 70 {
            "badge badge-orange"
        } else {
            "badge badge-red"
        }
    };
    let dash_offset = move || {
        let pct = clamped() as f64 / 100.0;
        263.89 * (1.0 - pct)
    };

    view! {
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;">
            <svg viewBox="0 0 220 128" style="width:100%;max-width:230px;overflow:visible;" aria-label="Readiness gauge">
                <path
                    d="M 26 110 A 84 84 0 0 1 194 110"
                    fill="none"
                    stroke="var(--fill)"
                    stroke-width="10"
                    stroke-linecap="round"
                />
                <path
                    d="M 26 110 A 84 84 0 0 1 194 110"
                    fill="none"
                    stroke=color
                    stroke-width="10"
                    stroke-linecap="round"
                    stroke-dasharray="263.89"
                    stroke-dashoffset={move || format!("{:.2}", dash_offset())}
                    style="transition: stroke-dashoffset 420ms var(--ease), stroke 260ms ease;"
                />
                <text
                    x="110"
                    y="92"
                    text-anchor="middle"
                    class="tabular"
                    style="font-size:38px;font-weight:500;fill:var(--label);"
                >
                    {move || format!("{}%", display_score.get())}
                </text>
            </svg>
            <div style="margin-top:4px;display:flex;align-items:center;gap:8px;">
                <span class=dot_badge>{status_text}</span>
                <span class="t-meta tabular">"85% threshold"</span>
            </div>
        </div>
    }
}

#[component]
pub fn SeverityBadge(severity: Severity) -> impl IntoView {
    view! {
        <span class=severity.badge_class()>{severity.label()}</span>
    }
}

#[component]
pub fn ProactiveBanner(
    actions: ReadSignal<Vec<RecommendedAction>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    readiness_score: Signal<i32>,
    cab_signed: ReadSignal<bool>,
    sound_enabled: ReadSignal<bool>,
    on_request_approve: Callback<RecommendedAction>,
    on_select_screen: Callback<ScreenId>,
    on_trace_risk: Callback<String>,
    on_reset: Callback<()>,
) -> impl IntoView {
    let next_action = Signal::derive(move || {
        let done = completed_action_ids.get();
        actions
            .get()
            .into_iter()
            .find(|a| !done.contains(&a.id.to_string()))
    });

    view! {
        <div
            class="apple-card"
            style="padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;"
        >
            {move || {
                if cab_signed.get() {
                    view! {
                        <div style="display:flex;align-items:center;gap:8px;">
                            <span class="status-dot" style="background:var(--green);"></span>
                            <span style="font-size:13.5px;font-weight:500;">"Release 2.8.0 cleared"</span>
                            <span class="t-meta mono tabular">{format!("{}%", readiness_score.get())}</span>
                        </div>
                        <button
                            class="btn btn-ghost"
                            style="height:30px;padding:0 10px;font-size:12.5px;"
                            on:click=move |_| {
                                play_sound(SoundEffect::Click, sound_enabled.get());
                                on_reset.run(());
                            }
                        >
                            <LineIcon kind=IconKind::RotateCcw />
                            <span>"Reset"</span>
                        </button>
                    }.into_any()
                } else if let Some(act) = next_action.get() {
                    let act_btn = act.clone();
                    let rid = act.risk_id.to_string();
                    view! {
                        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                            <span class="status-dot" style="background:var(--accent);"></span>
                            <span class="t-meta">"Next"</span>
                            <span style="font-size:13.5px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                                {act.title}
                            </span>
                            <span class="badge badge-green">{act.delta}</span>
                        </div>
                        <div style="display:flex;align-items:center;gap:6px;">
                            <button
                                class="btn btn-ghost"
                                style="height:30px;padding:0 10px;font-size:12.5px;"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_trace_risk.run(rid.clone());
                                }
                            >
                                "Trace"
                            </button>
                            <button
                                class="btn btn-primary"
                                style="height:30px;padding:0 12px;font-size:12.5px;"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Click, sound_enabled.get());
                                    on_request_approve.run(act_btn.clone());
                                }
                            >
                                "Fix"
                            </button>
                        </div>
                    }.into_any()
                } else {
                    view! {
                        <div style="display:flex;align-items:center;gap:8px;">
                            <span class="status-dot" style="background:var(--green);"></span>
                            <span style="font-size:13.5px;font-weight:500;">"All blockers resolved"</span>
                            <span class="badge badge-green">{format!("{}%", readiness_score.get())}</span>
                        </div>
                        <button
                            class="btn btn-primary"
                            style="height:30px;padding:0 12px;font-size:12.5px;"
                            on:click=move |_| {
                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                on_select_screen.run(ScreenId::Readiness);
                            }
                        >
                            "Sign CAB"
                        </button>
                    }.into_any()
                }
            }}
        </div>
    }
}

#[component]
pub fn NavSidebar(
    active: ReadSignal<ScreenId>,
    on_select: Callback<ScreenId>,
    collapsed: ReadSignal<bool>,
    set_collapsed: WriteSignal<bool>,
    sound_enabled: ReadSignal<bool>,
    pending_count: Signal<usize>,
    on_go_landing: Callback<()>,
) -> impl IntoView {
    let nav_ref = NodeRef::<leptos::html::Nav>::new();
    let (pill_y, set_pill_y) = signal(0.0f64);
    let (pill_h, set_pill_h) = signal(36.0f64);
    let (pill_ready, set_pill_ready) = signal(false);

    // Dynamically measure active nav button so the liquid glass pill + accent rail glide smoothly
    let measure_active = move || {
        let Some(nav_el) = nav_ref.get() else {
            return;
        };
        let nav_elem: &web_sys::Element = nav_el.as_ref();
        if let Ok(Some(active_el)) = nav_elem.query_selector(".nav-item[aria-current=\"page\"]") {
            let nav_rect = nav_elem.get_bounding_client_rect();
            let item_rect = active_el.get_bounding_client_rect();
            let top = (item_rect.top() - nav_rect.top()) + nav_elem.scroll_top() as f64;
            let height = item_rect.height();
            let _ = set_pill_y.try_set(top);
            let _ = set_pill_h.try_set(height);
            let _ = set_pill_ready.try_set(true);
        }
    };

    let measure_timer = StoredValue::new(None::<i32>);

    on_cleanup(move || {
        if let Some(win) = web_sys::window() {
            if let Some(id) = measure_timer.get_value() {
                win.clear_timeout_with_handle(id);
            }
        }
    });

    Effect::new(move |_| {
        let _active = active.get();
        let _col = collapsed.get();
        measure_active();
        if let Some(win) = web_sys::window() {
            if let Some(prev) = measure_timer.get_value() {
                win.clear_timeout_with_handle(prev);
            }
            // Re-measure after sidebar collapse transition settles
            let cb = wasm_bindgen::closure::Closure::once(move || {
                measure_active();
            });
            if let Ok(id) = win.set_timeout_with_callback_and_timeout_and_arguments_0(
                cb.as_ref().unchecked_ref(),
                40,
            ) {
                measure_timer.set_value(Some(id));
            }
            cb.forget();
        }
    });

    let nav_items = vec![
        ("Workspace", vec![
            (ScreenId::Overview, "Overview", IconKind::Grid, "1"),
            (ScreenId::Risks, "Risks", IconKind::Alert, "2"),
            (ScreenId::Graph, "Topology", IconKind::Topology, "3"),
        ]),
        ("Verification", vec![
            (ScreenId::Readiness, "Release gate", IconKind::Gauge, "4"),
            (ScreenId::Investigator, "Trace", IconKind::Trace, "5"),
            (ScreenId::Decisions, "Decisions", IconKind::Diff, "6"),
        ]),
        ("System", vec![
            (ScreenId::Actions, "Actions", IconKind::Action, "7"),
            (ScreenId::Settings, "Settings", IconKind::Settings, "8"),
        ]),
    ];

    view! {
        <aside class="sidebar apple-glass-bar" class:collapsed=move || collapsed.get()>
            <div class="sidebar-head">
                <button
                    class="brand-btn"
                    title="Landing page"
                    on:click=move |_| {
                        play_sound(SoundEffect::Tab, sound_enabled.get());
                        on_go_landing.run(());
                    }
                >
                    <span class="brand-mark">
                        <LineIcon kind=IconKind::Mark />
                    </span>
                    <Show when=move || !collapsed.get() fallback=|| ()>
                        <span style="font-size:15px;font-weight:600;letter-spacing:-0.01em;">"SENTINEL"</span>
                    </Show>
                </button>
                <button
                    class="icon-btn"
                    title="Toggle sidebar"
                    aria-label="Toggle sidebar"
                    on:click=move |_| {
                        play_sound(SoundEffect::Click, sound_enabled.get());
                        set_collapsed.update(|c| *c = !*c);
                    }
                >
                    <Show
                        when=move || collapsed.get()
                        fallback=|| view! { <LineIcon kind=IconKind::ChevronLeft /> }
                    >
                        <LineIcon kind=IconKind::ChevronRight />
                    </Show>
                </button>
            </div>

            <nav class="sidebar-nav" aria-label="Workspace" node_ref=nav_ref>
                <div
                    class="sidebar-active-pill"
                    aria-hidden="true"
                    style={move || {
                        let op = if pill_ready.get() { "1" } else { "0" };
                        format!(
                            "transform: translateY({:.1}px); height: {:.1}px; opacity: {};",
                            pill_y.get(),
                            pill_h.get(),
                            op
                        )
                    }}
                ></div>
                <div
                    class="sidebar-active-rail"
                    aria-hidden="true"
                    style={move || {
                        let op = if pill_ready.get() { "1" } else { "0" };
                        let rail_h = 20.0;
                        let rail_y = pill_y.get() + (pill_h.get() - rail_h) / 2.0;
                        format!(
                            "transform: translateY({:.1}px); height: {:.1}px; opacity: {};",
                            rail_y, rail_h, op
                        )
                    }}
                ></div>

                <div class="nav-group">
                    <button
                        class="nav-item"
                        title="Landing page"
                        on:click=move |_| {
                            play_sound(SoundEffect::Tab, sound_enabled.get());
                            on_go_landing.run(());
                        }
                    >
                        <span style="display:flex;align-items:center;gap:8px;">
                            <span class="nav-icon-wrap"><LineIcon kind=IconKind::Home /></span>
                            <Show when=move || !collapsed.get() fallback=|| ()>
                                <span>"Landing"</span>
                            </Show>
                        </span>
                        <Show when=move || !collapsed.get() fallback=|| ()>
                            <span class="keycap">"0"</span>
                        </Show>
                    </button>
                </div>

                {nav_items.into_iter().map(|(group_name, items)| {
                    view! {
                        <div class="nav-group">
                            <Show when=move || !collapsed.get() fallback=|| ()>
                                <div class="nav-group-label">{group_name}</div>
                            </Show>
                            {items.into_iter().map(|(id, label, icon, shortcut)| {
                                let is_active = Signal::derive(move || active.get() == id);
                                view! {
                                    <button
                                        class="nav-item"
                                        aria-current={move || if is_active.get() { "page" } else { "false" }}
                                        title=label
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            on_select.run(id);
                                        }
                                    >
                                        <span style="display:flex;align-items:center;gap:8px;min-width:0;">
                                            <span class="nav-icon-wrap"><LineIcon kind=icon /></span>
                                            <Show when=move || !collapsed.get() fallback=|| ()>
                                                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{label}</span>
                                            </Show>
                                        </span>
                                        <Show when=move || !collapsed.get() fallback=|| ()>
                                            {if id == ScreenId::Actions {
                                                view! {
                                                    <span class="t-meta mono">{move || pending_count.get()}</span>
                                                }.into_any()
                                            } else {
                                                view! {
                                                    <span class="keycap">{shortcut}</span>
                                                }.into_any()
                                            }}
                                        </Show>
                                    </button>
                                }
                            }).collect_view()}
                        </div>
                    }
                }).collect_view()}
            </nav>
        </aside>
    }
}

#[component]
pub fn MobileTabBar(
    active: ReadSignal<ScreenId>,
    on_select: Callback<ScreenId>,
    on_go_landing: Callback<()>,
    sound_enabled: ReadSignal<bool>,
) -> impl IntoView {
    let tabs = [
        (ScreenId::Overview, "Overview", IconKind::Grid),
        (ScreenId::Risks, "Risks", IconKind::Alert),
        (ScreenId::Graph, "Map", IconKind::Topology),
        (ScreenId::Readiness, "Gate", IconKind::Gauge),
        (ScreenId::Investigator, "Trace", IconKind::Trace),
        (ScreenId::Decisions, "ADR", IconKind::Diff),
        (ScreenId::Actions, "Actions", IconKind::Action),
        (ScreenId::Settings, "Settings", IconKind::Settings),
    ];
    view! {
        <nav class="mobile-tabbar apple-glass" aria-label="Navigation">
            <button
                class="tab-btn"
                on:click=move |_| {
                    play_sound(SoundEffect::Tab, sound_enabled.get());
                    on_go_landing.run(());
                }
            >
                <LineIcon kind=IconKind::Home />
                <span>"Home"</span>
            </button>
            {tabs.into_iter().map(|(id, label, icon)| {
                let is_active = Signal::derive(move || active.get() == id);
                view! {
                    <button
                        class="tab-btn"
                        aria-current={move || if is_active.get() { "page" } else { "false" }}
                        on:click=move |_| {
                            play_sound(SoundEffect::Tab, sound_enabled.get());
                            on_select.run(id);
                        }
                    >
                        <LineIcon kind=icon />
                        <span>{label}</span>
                    </button>
                }
            }).collect_view()}
        </nav>
    }
}

#[component]
pub fn ApprovalModal(
    action: Signal<Option<RecommendedAction>>,
    on_close: Callback<()>,
    on_confirm: Callback<RecommendedAction>,
) -> impl IntoView {
    view! {
        <Show when=move || action.get().is_some() fallback=|| ()>
            {move || {
                let Some(act) = action.get() else {
                    return ().into_any();
                };
                let act_confirm = act.clone();
                view! {
                    <div
                        class="modal-backdrop"
                        role="dialog"
                        aria-modal="true"
                        on:click=move |_| on_close.run(())
                    >
                        <div class="modal-sheet anim-sheet" on:click=move |ev| ev.stop_propagation()>
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                                <h3 class="t-title-2">{act.title}</h3>
                                <span class="badge badge-green">{act.delta}</span>
                            </div>

                            <div class="apple-card" style="margin-top:16px;padding:12px 16px;background:var(--bg-grouped);">
                                <div class="t-meta" style="margin-bottom:8px;">
                                    {format!("{} · {}", act.target, act.channel)}
                                </div>
                                <pre style="margin:0;font-family:var(--font-mono);font-size:12px;color:var(--label);overflow-x:auto;line-height:1.5;">
                                    {act.payload_json}
                                </pre>
                            </div>

                            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:20px;">
                                <button class="btn btn-secondary" on:click=move |_| on_close.run(())>
                                    "Cancel"
                                </button>
                                <button
                                    class="btn btn-primary"
                                    on:click=move |_| on_confirm.run(act_confirm.clone())
                                >
                                    "Execute"
                                </button>
                            </div>
                        </div>
                    </div>
                }.into_any()
            }}
        </Show>
    }
}

#[component]
pub fn McpStatusPill(
    status: ReadSignal<McpStatus>,
    on_click: Callback<()>,
) -> impl IntoView {
    view! {
        <button
            class="btn btn-secondary"
            style="height:30px;padding:0 10px;border-radius:var(--r-pill);font-size:12px;gap:6px;"
            title="Connect MCP server"
            on:click=move |_| on_click.run(())
        >
            {move || match status.get() {
                McpStatus::Connected { mode, .. } if mode == "LIVE_ATLASSIAN_CLOUD" => view! {
                    <>
                        <span class="status-dot" style="background:var(--green);"></span>
                        <span>"MCP · Live"</span>
                    </>
                }.into_any(),
                McpStatus::Connected { .. } => view! {
                    <>
                        <span class="status-dot" style="background:var(--orange);"></span>
                        <span>"MCP · Sandbox"</span>
                    </>
                }.into_any(),
                McpStatus::Connecting => view! {
                    <>
                        <span class="status-dot" style="background:var(--accent);"></span>
                        <span>"Syncing"</span>
                    </>
                }.into_any(),
                McpStatus::Error(_) => view! {
                    <>
                        <span class="status-dot" style="background:var(--red);"></span>
                        <span>"MCP error"</span>
                    </>
                }.into_any(),
                McpStatus::Disconnected => view! {
                    <>
                        <span class="status-dot" style="background:var(--label-3);"></span>
                        <span>"Demo"</span>
                    </>
                }.into_any(),
            }}
        </button>
    }
}

#[component]
pub fn McpConnectModal(
    open: ReadSignal<bool>,
    set_open: WriteSignal<bool>,
    url: ReadSignal<String>,
    set_url: WriteSignal<String>,
    token: ReadSignal<String>,
    set_token: WriteSignal<String>,
    status: ReadSignal<McpStatus>,
    hydrated: ReadSignal<bool>,
    sound_enabled: ReadSignal<bool>,
    on_connect: Callback<()>,
    on_disconnect: Callback<()>,
) -> impl IntoView {
    view! {
        <Show when=move || open.get() fallback=|| ()>
            <div
                class="modal-backdrop"
                role="dialog"
                aria-modal="true"
                aria-label="Connect MCP server"
                on:click=move |_| set_open.set(false)
            >
                <div
                    class="modal-sheet anim-sheet"
                    style="max-width:520px;"
                    on:click=move |ev| ev.stop_propagation()
                >
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                        <h3 class="t-title-2">"MCP server connection"</h3>
                        <button
                            class="btn btn-ghost"
                            style="height:28px;padding:0 8px;font-size:12px;"
                            on:click=move |_| set_open.set(false)
                        >
                            "Esc"
                        </button>
                    </div>
                    <p class="t-sub" style="margin-top:6px;">
                        "Connect a SENTINEL MCP server to fetch live Jira, Confluence ADR, and audit data."
                    </p>

                    <form
                        novalidate
                        on:submit=move |ev| {
                            ev.prevent_default();
                            if !matches!(status.get_untracked(), McpStatus::Connecting) {
                                play_sound(SoundEffect::Click, sound_enabled.get());
                                on_connect.run(());
                            }
                        }
                    >
                        <div style="display:flex;flex-direction:column;gap:12px;margin-top:16px;">
                            <label style="display:flex;flex-direction:column;gap:6px;">
                                <span class="t-meta">"Server URL"</span>
                                <input
                                    class="input-field"
                                    type="url"
                                    placeholder="http://127.0.0.1:3001"
                                    prop:value=move || url.get()
                                    on:input=move |ev| set_url.set(event_target_value(&ev))
                                />
                            </label>
                            <label style="display:flex;flex-direction:column;gap:6px;">
                                <span class="t-meta">"Bearer token (optional, session memory only)"</span>
                                <input
                                    class="input-field"
                                    type="password"
                                    placeholder="Matches MCP_AUTH_TOKEN"
                                    autocomplete="off"
                                    prop:value=move || token.get()
                                    on:input=move |ev| set_token.set(event_target_value(&ev))
                                />
                            </label>
                        </div>

                        {move || match status.get() {
                            McpStatus::Connected { mode, site_url, latency_ms, release } => {
                                let is_live = mode == "LIVE_ATLASSIAN_CLOUD";
                                view! {
                                    <div class="apple-card" style=if is_live { "margin-top:14px;padding:12px 14px;background:var(--green-tint);" } else { "margin-top:14px;padding:12px 14px;background:var(--orange-tint);" }>
                                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                                            <span style="font-size:13px;font-weight:500;">
                                                {if is_live { "Connected · Live Atlassian Cloud" } else { "Connected · MCP Sandbox Mode" }}
                                            </span>
                                            <span class="t-meta mono">{format!("{} ms", latency_ms)}</span>
                                        </div>
                                        <div class="t-meta mono" style="margin-top:4px;overflow:hidden;text-overflow:ellipsis;">
                                            {format!("{} · Release {}", site_url, release)}
                                        </div>
                                    </div>
                                }.into_any()
                            }
                            McpStatus::Error(err) => view! {
                                <div class="apple-card" style="margin-top:14px;padding:12px 14px;background:var(--red-tint);color:var(--red-text);font-size:13px;">
                                    {err}
                                </div>
                            }.into_any(),
                            McpStatus::Connecting => view! {
                                <div class="t-meta" style="margin-top:14px;">"Connecting to MCP server..."</div>
                            }.into_any(),
                            McpStatus::Disconnected => view! {
                                <div class="apple-card" style="margin-top:14px;padding:12px 14px;background:var(--bg-grouped);">
                                    <div class="t-meta" style="margin-bottom:6px;">"Start local MCP bridge"</div>
                                    <pre style="margin:0;font-family:var(--font-mono);font-size:11px;color:var(--label-2);overflow-x:auto;line-height:1.45;">
                                        "cd mcp-server && MCP_TRANSPORT=sse \\\n  MCP_ALLOWED_ORIGIN=https://ig-arch07.vercel.app \\\n  node dist/index.js"
                                    </pre>
                                </div>
                            }.into_any(),
                        }}

                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:18px;flex-wrap:wrap;">
                            <Show
                                when={move || hydrated.get() || matches!(status.get(), McpStatus::Connected { .. })}
                                fallback=|| view! { <span></span> }
                            >
                                <button
                                    type="button"
                                    class="btn btn-ghost"
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Click, sound_enabled.get());
                                        on_disconnect.run(());
                                    }
                                >
                                    "Disconnect"
                                </button>
                            </Show>
                            <div style="display:flex;gap:8px;">
                                <button
                                    type="button"
                                    class="btn btn-secondary"
                                    on:click=move |_| set_open.set(false)
                                >
                                    "Close"
                                </button>
                                <button
                                    type="submit"
                                    class="btn btn-primary"
                                    disabled={move || matches!(status.get(), McpStatus::Connecting)}
                                >
                                    {move || match status.get() {
                                        McpStatus::Connecting => "Connecting...",
                                        McpStatus::Connected { .. } => "Sync now",
                                        _ => "Connect",
                                    }}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </Show>
    }
}

#[component]
pub fn CommandPalette(
    open: ReadSignal<bool>,
    set_open: WriteSignal<bool>,
    risks: ReadSignal<Vec<RiskItem>>,
    actions: ReadSignal<Vec<RecommendedAction>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    sound_enabled: ReadSignal<bool>,
    on_go_landing: Callback<()>,
    on_select_screen: Callback<ScreenId>,
    on_select_risk: Callback<String>,
    on_request_approve: Callback<RecommendedAction>,
    on_reset: Callback<()>,
) -> impl IntoView {
    let (query, set_query) = signal(String::new());
    let input_ref = NodeRef::<leptos::html::Input>::new();

    Effect::new(move |_| {
        if open.get() {
            let _ = set_query.try_set(String::new());
            if let Some(el) = input_ref.get() {
                let _ = el.focus();
            }
        }
    });

    let pages = [
        ("Landing", "Page", None::<ScreenId>),
        ("Overview", "Page", Some(ScreenId::Overview)),
        ("Risks", "Page", Some(ScreenId::Risks)),
        ("Topology", "Page", Some(ScreenId::Graph)),
        ("Release gate", "Page", Some(ScreenId::Readiness)),
        ("Trace", "Page", Some(ScreenId::Investigator)),
        ("Decisions", "Page", Some(ScreenId::Decisions)),
        ("Actions", "Page", Some(ScreenId::Actions)),
        ("Settings", "Page", Some(ScreenId::Settings)),
    ];

    view! {
        <Show when=move || open.get() fallback=|| ()>
            <div
                class="modal-backdrop"
                role="dialog"
                aria-modal="true"
                aria-label="Command palette"
                on:click=move |_| {
                    set_query.set(String::new());
                    set_open.set(false);
                }
            >
                <div
                    class="modal-sheet anim-sheet"
                    style="padding:16px;max-width:520px;"
                    on:click=move |ev| ev.stop_propagation()
                >
                    <div style="display:flex;align-items:center;gap:10px;padding-bottom:12px;border-bottom:0.5px solid var(--separator);">
                        <LineIcon kind=IconKind::Search />
                        <input
                            class="input-field"
                            style="flex:1;border:0;background:transparent;padding:0;height:32px;"
                            type="search"
                            placeholder="Jump to page, risk, or fix"
                            node_ref=input_ref
                            prop:value=move || query.get()
                            on:input=move |ev| set_query.set(event_target_value(&ev))
                        />
                        <button
                            class="btn btn-ghost"
                            style="height:26px;padding:0 8px;font-size:11px;"
                            on:click=move |_| {
                                set_query.set(String::new());
                                set_open.set(false);
                            }
                        >
                            "Esc"
                        </button>
                    </div>

                    <div class="apple-list" style="margin-top:12px;max-height:340px;overflow-y:auto;background:var(--bg-grouped);">
                        {move || {
                            let q = query.get().to_lowercase();
                            let matched_pages: Vec<_> = pages
                                .into_iter()
                                .filter(|(label, _, _)| q.is_empty() || label.to_lowercase().contains(&q))
                                .collect();
                            let matched_risks: Vec<_> = risks
                                .get()
                                .into_iter()
                                .filter(|r| q.is_empty() || r.ticket.to_lowercase().contains(&q) || r.title.to_lowercase().contains(&q))
                                .collect();
                            let done = completed_action_ids.get();
                            let matched_actions: Vec<_> = actions
                                .get()
                                .into_iter()
                                .filter(|a| !done.contains(&a.id.to_string()) && (q.is_empty() || a.title.to_lowercase().contains(&q)))
                                .collect();
                            let show_reset = q.is_empty() || "reset".contains(&q) || "simulation".contains(&q);

                            if matched_pages.is_empty() && matched_risks.is_empty() && matched_actions.is_empty() && !show_reset {
                                return view! {
                                    <div class="apple-list-row" style="justify-content:center;color:var(--label-3);">
                                        "No matching commands"
                                    </div>
                                }.into_any();
                            }

                            let page_rows = matched_pages.into_iter().map(|(label, kind, target)| {
                                view! {
                                    <button
                                        class="apple-list-row"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            set_query.set(String::new());
                                            set_open.set(false);
                                            match target {
                                                Some(s) => on_select_screen.run(s),
                                                None => on_go_landing.run(()),
                                            }
                                        }
                                    >
                                        <span style="font-size:13.5px;font-weight:500;">{label}</span>
                                        <span class="t-meta">{kind}</span>
                                    </button>
                                }
                            }).collect_view();

                            let risk_rows = matched_risks.into_iter().map(|r| {
                                let rid = r.id.to_string();
                                view! {
                                    <button
                                        class="apple-list-row"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                            set_query.set(String::new());
                                            set_open.set(false);
                                            on_select_risk.run(rid.clone());
                                            on_select_screen.run(ScreenId::Risks);
                                        }
                                    >
                                        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                                            <span class="t-meta mono" style="color:var(--accent-text);">{r.ticket}</span>
                                            <span style="font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{r.title}</span>
                                        </div>
                                        <span class="t-meta">"Risk"</span>
                                    </button>
                                }
                            }).collect_view();

                            let action_rows = matched_actions.into_iter().map(|a| {
                                let act_run = a.clone();
                                view! {
                                    <button
                                        class="apple-list-row"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                            set_query.set(String::new());
                                            set_open.set(false);
                                            on_request_approve.run(act_run.clone());
                                        }
                                    >
                                        <span style="font-size:13.5px;font-weight:500;">{a.title}</span>
                                        <span class="badge badge-green">{a.delta}</span>
                                    </button>
                                }
                            }).collect_view();

                            let reset_row = if show_reset {
                                view! {
                                    <button
                                        class="apple-list-row"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                            set_query.set(String::new());
                                            set_open.set(false);
                                            on_reset.run(());
                                        }
                                    >
                                        <span style="font-size:13.5px;font-weight:500;">"Reset simulation state"</span>
                                        <span class="t-meta">"System"</span>
                                    </button>
                                }.into_any()
                            } else {
                                ().into_any()
                            };

                            view! {
                                <>
                                    {page_rows}
                                    {risk_rows}
                                    {action_rows}
                                    {reset_row}
                                </>
                            }.into_any()
                        }}
                    </div>
                </div>
            </div>
        </Show>
    }
}
