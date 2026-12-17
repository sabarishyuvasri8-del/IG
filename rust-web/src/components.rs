use leptos::prelude::*;

use crate::audio::{play_sound, SoundEffect};
use crate::data::{RecommendedAction, ScreenId, Severity};

#[component]
pub fn ReadinessGauge(score: Signal<i32>) -> impl IntoView {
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
            "Ready to Ship"
        } else if s >= 70 {
            "Conditional Hold"
        } else {
            "Blocked — Action Required"
        }
    };
    // Semi-circle circumference for r=84 is pi * 84 ~= 263.89
    let dash_offset = move || {
        let pct = clamped() as f64 / 100.0;
        263.89 * (1.0 - pct)
    };

    view! {
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px 0;">
            <svg viewBox="0 0 220 132" style="width:100%;max-width:240px;overflow:visible;" aria-label="Release readiness gauge">
                <path
                    d="M 26 112 A 84 84 0 0 1 194 112"
                    fill="none"
                    stroke="var(--fill-tertiary)"
                    stroke-width="14"
                    stroke-linecap="round"
                />
                <path
                    d="M 26 112 A 84 84 0 0 1 194 112"
                    fill="none"
                    stroke=color
                    stroke-width="14"
                    stroke-linecap="round"
                    stroke-dasharray="263.89"
                    stroke-dashoffset=move || format!("{:.2}", dash_offset())
                    style="transition: stroke-dashoffset 520ms cubic-bezier(0.32, 0.72, 0, 1), stroke 320ms ease;"
                />
                <text
                    x="110"
                    y="92"
                    text-anchor="middle"
                    style="font-size:38px;font-weight:700;fill:var(--label);font-variant-numeric:tabular-nums;"
                >
                    {move || format!("{}%", clamped())}
                </text>
                <text
                    x="110"
                    y="114"
                    text-anchor="middle"
                    style="font-size:11px;font-weight:600;fill:var(--label-secondary);letter-spacing:0.04em;"
                >
                    "READINESS INDEX"
                </text>
            </svg>
            <div style="margin-top:4px;font-size:13px;font-weight:600;" style:color=color>
                {status_text}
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
pub fn NavSidebar(
    active: ReadSignal<ScreenId>,
    set_active: WriteSignal<ScreenId>,
    collapsed: ReadSignal<bool>,
    set_collapsed: WriteSignal<bool>,
    sound_enabled: ReadSignal<bool>,
    pending_count: Signal<usize>,
    on_go_landing: Callback<()>,
) -> impl IntoView {
    let nav_items = vec![
        ("Overview", vec![
            (ScreenId::Overview, "Command Center", "⌘1"),
            (ScreenId::Risks, "Risk Explorer", "⌘2"),
            (ScreenId::Graph, "Dependency Map", "⌘3"),
        ]),
        ("Verification", vec![
            (ScreenId::Readiness, "Release Guardian", "⌘4"),
            (ScreenId::Investigator, "AI Investigator", "⌘5"),
            (ScreenId::Decisions, "Decision Intel", "⌘6"),
        ]),
        ("Execution", vec![
            (ScreenId::Actions, "Action Center", "⌘7"),
            (ScreenId::Settings, "Settings", "⌘8"),
        ]),
    ];

    view! {
        <aside class="sidebar apple-glass-bar" class:collapsed=move || collapsed.get()>
            <div class="sidebar-head">
                <button
                    class="brand-btn"
                    title="Return to SENTINEL Landing"
                    on:click=move |_| {
                        play_sound(SoundEffect::Tab, sound_enabled.get());
                        on_go_landing.run(());
                    }
                >
                    <span class="brand-icon">"S"</span>
                    <Show when=move || !collapsed.get() fallback=|| ()>
                        <div style="text-align:left;min-width:0;">
                            <div style="font-size:14px;font-weight:700;letter-spacing:-0.01em;color:var(--label);">"SENTINEL"</div>
                            <div style="font-size:11px;color:var(--label-secondary);">"Rust / Wasm Core"</div>
                        </div>
                    </Show>
                </button>
                <button
                    class="icon-btn"
                    title="Toggle Sidebar"
                    aria-label="Toggle Sidebar"
                    on:click=move |_| {
                        play_sound(SoundEffect::Click, sound_enabled.get());
                        set_collapsed.update(|c| *c = !*c);
                    }
                >
                    {move || if collapsed.get() { "›" } else { "‹" }}
                </button>
            </div>

            <nav class="sidebar-nav" aria-label="Workspace Navigation">
                {nav_items.into_iter().map(|(group_name, items)| {
                    view! {
                        <div>
                            <Show when=move || !collapsed.get() fallback=|| ()>
                                <div class="nav-group-label">{group_name}</div>
                            </Show>
                            {items.into_iter().map(|(id, label, shortcut)| {
                                let is_active = move || active.get() == id;
                                view! {
                                    <button
                                        class="nav-item"
                                        class:active=is_active
                                        title=label
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            set_active.set(id);
                                        }
                                    >
                                        <span style="display:flex;align-items:center;gap:8px;min-width:0;">
                                            <span style="width:7px;height:7px;border-radius:99px;flex-shrink:0;"
                                                style:background=move || if is_active() { "var(--accent)" } else { "var(--label-tertiary)" }
                                            ></span>
                                            <Show when=move || !collapsed.get() fallback=|| ()>
                                                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{label}</span>
                                            </Show>
                                        </span>
                                        <Show when=move || !collapsed.get() fallback=|| ()>
                                            {if id == ScreenId::Actions {
                                                view! {
                                                    <span class="badge badge-blue" style="font-size:10px;padding:1px 6px;">
                                                        {move || pending_count.get()}
                                                    </span>
                                                }.into_any()
                                            } else {
                                                view! {
                                                    <span style="font-size:10px;color:var(--label-tertiary);font-family:var(--font-mono);">
                                                        {shortcut}
                                                    </span>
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
    set_active: WriteSignal<ScreenId>,
    sound_enabled: ReadSignal<bool>,
) -> impl IntoView {
    let tabs = [
        (ScreenId::Overview, "Overview"),
        (ScreenId::Risks, "Risks"),
        (ScreenId::Graph, "Map"),
        (ScreenId::Readiness, "Gate"),
        (ScreenId::Actions, "Actions"),
    ];
    view! {
        <nav class="mobile-tabbar apple-glass" aria-label="Quick Navigation">
            {tabs.into_iter().map(|(id, label)| {
                view! {
                    <button
                        class="tab-btn"
                        class:active=move || active.get() == id
                        on:click=move |_| {
                            play_sound(SoundEffect::Tab, sound_enabled.get());
                            set_active.set(id);
                        }
                    >
                        {label}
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
                let act = action.get().unwrap();
                let act_confirm = act.clone();
                view! {
                    <div
                        class="modal-backdrop"
                        role="dialog"
                        aria-modal="true"
                        on:click=move |_| on_close.run(())
                    >
                        <div class="modal-sheet anim-sheet" on:click=move |ev| ev.stop_propagation()>
                            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">
                                <div>
                                    <div class="t-eyebrow">"Mutating Action Confirmation"</div>
                                    <h3 class="t-title-2" style="margin-top:4px;">{act.title}</h3>
                                </div>
                                <span class="badge badge-green">{act.delta}</span>
                            </div>

                            <p class="t-sub" style="margin-top:10px;line-height:1.5;">{act.description}</p>

                            <div class="apple-card" style="margin-top:16px;padding:12px 14px;background:var(--bg-grouped);">
                                <div class="t-eyebrow" style="margin-bottom:6px;">
                                    {format!("Target: {} • {}", act.target, act.channel)}
                                </div>
                                <pre style="margin:0;font-family:var(--font-mono);font-size:11.5px;color:var(--label);overflow-x:auto;line-height:1.5;">
                                    {act.payload_json}
                                </pre>
                            </div>

                            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px;">
                                <button class="btn btn-secondary" on:click=move |_| on_close.run(())>
                                    "Cancel"
                                </button>
                                <button
                                    class="btn btn-primary"
                                    on:click=move |_| on_confirm.run(act_confirm.clone())
                                >
                                    "Approve & Execute"
                                </button>
                            </div>
                        </div>
                    </div>
                }
            }}
        </Show>
    }
}
