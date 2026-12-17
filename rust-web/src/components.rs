use leptos::prelude::*;

use crate::audio::{play_sound, SoundEffect};
use crate::data::{RecommendedAction, RiskItem, ScreenId, Severity};
use crate::icons::{IconKind, LineIcon};

#[component]
pub fn ReadinessGauge(score: Signal<i32>) -> impl IntoView {
    let (display_score, set_display_score) = signal(score.get_untracked().clamp(0, 100));

    Effect::new(move |_| {
        let target = score.get().clamp(0, 100);
        let start = display_score.get_untracked();
        if start == target {
            return;
        }
        let Some(win) = web_sys::window() else {
            let _ = set_display_score.try_set(target);
            return;
        };
        let step_count = 10;
        for step in 1..=step_count {
            let progress = step as f64 / step_count as f64;
            let eased = 1.0 - (1.0 - progress).powi(3);
            let val = (start as f64 + (target - start) as f64 * eased).round() as i32;
            let cb = wasm_bindgen::closure::Closure::once(move || {
                let _ = set_display_score.try_set(val);
            });
            let _ = win.set_timeout_with_callback_and_timeout_and_arguments_0(
                wasm_bindgen::JsCast::unchecked_ref(cb.as_ref()),
                step * 22,
            );
            cb.forget();
        }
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
                    stroke-dashoffset=move || format!("{:.2}", dash_offset())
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
                    let rid = act.risk_id;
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
                                    let _ = rid;
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_select_screen.run(ScreenId::Investigator);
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

            <nav class="sidebar-nav" aria-label="Workspace">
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
                                let is_active = move || active.get() == id;
                                view! {
                                    <button
                                        class="nav-item"
                                        attr:aria-current=move || if is_active() { "page" } else { "false" }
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
                let is_active = move || active.get() == id;
                view! {
                    <button
                        class="tab-btn"
                        attr:aria-current=move || if is_active() { "page" } else { "false" }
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
) -> impl IntoView {
    let (query, set_query) = signal(String::new());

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
                            autofocus=true
                            prop:value=move || query.get()
                            on:input=move |ev| set_query.set(event_target_value(&ev))
                        />
                        <span class="keycap">"Esc"</span>
                    </div>

                    <div class="apple-list" style="margin-top:12px;max-height:340px;overflow-y:auto;background:var(--bg-grouped);">
                        {move || {
                            let q = query.get().to_lowercase();
                            let page_rows = pages.into_iter().filter(|(label, _, _)| {
                                q.is_empty() || label.to_lowercase().contains(&q)
                            }).map(|(label, kind, target)| {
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

                            let risk_rows = risks.get().into_iter().filter(|r| {
                                q.is_empty() || r.ticket.to_lowercase().contains(&q) || r.title.to_lowercase().contains(&q)
                            }).map(|r| {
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
                                        <div style="display:flex;align-items:center;gap:8px;">
                                            <span class="t-meta mono" style="color:var(--accent-text);">{r.ticket}</span>
                                            <span style="font-size:13.5px;">{r.title}</span>
                                        </div>
                                        <span class="t-meta">"Risk"</span>
                                    </button>
                                }
                            }).collect_view();

                            let done = completed_action_ids.get();
                            let action_rows = actions.get().into_iter().filter(|a| {
                                !done.contains(&a.id.to_string()) && (q.is_empty() || a.title.to_lowercase().contains(&q))
                            }).map(|a| {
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

                            view! {
                                <>
                                    {page_rows}
                                    {risk_rows}
                                    {action_rows}
                                </>
                            }
                        }}
                    </div>
                </div>
            </div>
        </Show>
    }
}
