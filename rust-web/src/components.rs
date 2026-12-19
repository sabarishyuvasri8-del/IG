use std::cell::RefCell;
use std::rc::Rc;

use leptos::prelude::*;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::JsCast;

use crate::audio::{play_sound, SoundEffect};
use crate::data::{RecommendedAction, RiskItem, ScreenId, Severity};
use crate::icons::{IconKind, LineIcon};
use crate::mcp::McpStatus;

// ==========================================================================
// Toast Notifications & Empty States
// ==========================================================================

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum ToastTone {
    Info,
    Success,
    Error,
}

impl ToastTone {
    fn as_attr(self) -> &'static str {
        match self {
            ToastTone::Info => "info",
            ToastTone::Success => "success",
            ToastTone::Error => "error",
        }
    }

    fn dot_color(self) -> &'static str {
        match self {
            ToastTone::Info => "var(--accent)",
            ToastTone::Success => "var(--green)",
            ToastTone::Error => "var(--red)",
        }
    }
}

#[derive(Clone, PartialEq, Debug)]
pub struct ToastItem {
    pub id: u64,
    pub tone: ToastTone,
    pub message: String,
}

#[component]
pub fn ToastHost(toasts: ReadSignal<Vec<ToastItem>>) -> impl IntoView {
    view! {
        <div class="toast-stack" aria-live="polite" aria-atomic="false">
            <For
                each=move || toasts.get()
                key=|t| t.id
                children=move |toast| {
                    let tone = toast.tone;
                    view! {
                        <div
                            class="toast-item anim-sheet"
                            data-tone=tone.as_attr()
                            role={if tone == ToastTone::Error { "alert" } else { "status" }}
                        >
                            <span
                                class="status-dot"
                                style=format!("background:{};", tone.dot_color())
                                aria-hidden="true"
                            ></span>
                            <span>{toast.message}</span>
                        </div>
                    }
                }
            />
        </div>
    }
}

#[component]
pub fn EmptyState(
    title: &'static str,
    description: &'static str,
    #[prop(optional)] action_label: Option<&'static str>,
    #[prop(optional)] on_action: Option<Callback<()>>,
) -> impl IntoView {
    view! {
        <div class="empty-state">
            <div class="empty-state-title">{title}</div>
            <div class="empty-state-desc">{description}</div>
            {match (action_label, on_action) {
                (Some(lbl), Some(cb)) => view! {
                    <button
                        type="button"
                        class="btn btn-secondary btn-sm"
                        style="margin-top:4px;"
                        on:click=move |_| cb.run(())
                    >
                        {lbl}
                    </button>
                }.into_any(),
                _ => ().into_any(),
            }}
        </div>
    }
}

// ==========================================================================
// Modal Focus Management Helpers (Capture, Trap, Restore)
// ==========================================================================

pub fn capture_active_element() -> Option<web_sys::HtmlElement> {
    web_sys::window()
        .and_then(|w| w.document())
        .and_then(|d| d.active_element())
        .and_then(|el| el.dyn_into::<web_sys::HtmlElement>().ok())
}

pub fn restore_focus(prev: &Option<web_sys::HtmlElement>) {
    if let Some(el) = prev {
        if el.is_connected() {
            let _ = el.focus();
        }
    }
}

pub fn focus_first_in(container: &web_sys::Element) {
    let selector = "input:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex='-1'])";
    if let Ok(Some(el)) = container.query_selector(selector) {
        if let Ok(html) = el.dyn_into::<web_sys::HtmlElement>() {
            let _ = html.focus();
        }
    }
}

pub fn trap_tab_key(ev: &web_sys::KeyboardEvent, container: &web_sys::Element) {
    if ev.key() != "Tab" {
        return;
    }
    let selector = "button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
    let Ok(list) = container.query_selector_all(selector) else {
        return;
    };
    let len = list.length();
    if len == 0 {
        return;
    }
    let first = list.item(0).and_then(|n| n.dyn_into::<web_sys::HtmlElement>().ok());
    let last = list.item(len - 1).and_then(|n| n.dyn_into::<web_sys::HtmlElement>().ok());
    let active = web_sys::window()
        .and_then(|w| w.document())
        .and_then(|d| d.active_element());

    if ev.shift_key() {
        let on_first = active
            .as_ref()
            .zip(first.as_ref())
            .is_some_and(|(a, f)| a.is_same_node(Some(f.as_ref())));
        let inside = active
            .as_ref()
            .is_some_and(|a| container.contains(Some(a.as_ref())));
        if on_first || !inside {
            if let Some(l) = last {
                ev.prevent_default();
                let _ = l.focus();
            }
        }
    } else {
        let on_last = active
            .as_ref()
            .zip(last.as_ref())
            .is_some_and(|(a, l)| a.is_same_node(Some(l.as_ref())));
        let inside = active
            .as_ref()
            .is_some_and(|a| container.contains(Some(a.as_ref())));
        if on_last || !inside {
            if let Some(f) = first {
                ev.prevent_default();
                let _ = f.focus();
            }
        }
    }
}

pub fn copy_text_with_toast(text: &str, ok_msg: &'static str, on_toast: Callback<(ToastTone, String)>) {
    let Some(win) = web_sys::window() else {
        on_toast.run((ToastTone::Error, "Clipboard unavailable".to_string()));
        return;
    };
    let promise = win.navigator().clipboard().write_text(text);
    let ok_msg_s = ok_msg.to_string();
    let on_ok = Closure::once(move |_: wasm_bindgen::JsValue| {
        on_toast.run((ToastTone::Success, ok_msg_s));
    });
    let on_err = Closure::once(move |_: wasm_bindgen::JsValue| {
        on_toast.run((ToastTone::Error, "Clipboard permission denied".to_string()));
    });
    let _ = promise.then2(&on_ok, &on_err);
    on_ok.forget();
    on_err.forget();
}

fn prefers_reduced_motion() -> bool {
    web_sys::window()
        .and_then(|w| w.match_media("(prefers-reduced-motion: reduce)").ok().flatten())
        .map(|mq| mq.matches())
        .unwrap_or(false)
}

// ==========================================================================
// ReadinessGauge — Panic-safe single rAF closure synced 420ms with CSS arc
// ==========================================================================

#[component]
pub fn ReadinessGauge(score: Signal<i32>) -> impl IntoView {
    let (display_score, set_display_score) = signal(score.get_untracked().clamp(0, 100));
    let raf_id = StoredValue::new_local(None::<i32>);
    let raf_cb: StoredValue<Rc<RefCell<Option<Closure<dyn FnMut(f64)>>>>, LocalStorage> =
        StoredValue::new_local(Rc::new(RefCell::new(None)));

    let cancel_raf = move || {
        if let (Some(win), Some(id)) = (web_sys::window(), raf_id.get_value()) {
            let _ = win.cancel_animation_frame(id);
            raf_id.set_value(None);
        }
    };

    on_cleanup(move || {
        cancel_raf();
    });

    Effect::new(move |_| {
        let target = score.get().clamp(0, 100);
        cancel_raf();
        let start = display_score.get_untracked();
        if start == target {
            return;
        }
        let Some(win) = web_sys::window() else {
            let _ = set_display_score.try_set(target);
            return;
        };
        if prefers_reduced_motion() {
            let _ = set_display_score.try_set(target);
            return;
        }

        let start_ms: Rc<RefCell<Option<f64>>> = Rc::new(RefCell::new(None));
        let duration_ms = 420.0f64;
        let cb_slot = raf_cb.get_value();
        let cb_slot_inner = Rc::clone(&cb_slot);
        let start_ms_inner = Rc::clone(&start_ms);

        // Reuse a single slot and never drop the Closure inside its own rAF invocation.
        let closure = Closure::<dyn FnMut(f64)>::new(move |ts: f64| {
            let t0 = {
                let mut g = start_ms_inner.borrow_mut();
                *g.get_or_insert(ts)
            };
            let progress = ((ts - t0) / duration_ms).clamp(0.0, 1.0);
            let eased = 1.0 - (1.0 - progress).powi(3);
            let val = (start as f64 + (target - start) as f64 * eased).round() as i32;
            let _ = set_display_score.try_set(val);

            if progress < 1.0 {
                if let Some(w) = web_sys::window() {
                    if let Some(cb_ref) = cb_slot_inner.borrow().as_ref() {
                        if let Ok(next_id) =
                            w.request_animation_frame(cb_ref.as_ref().unchecked_ref())
                        {
                            raf_id.set_value(Some(next_id));
                        }
                    }
                }
            } else {
                raf_id.set_value(None);
            }
        });

        let first_id = win
            .request_animation_frame(closure.as_ref().unchecked_ref())
            .ok();
        *cb_slot.borrow_mut() = Some(closure);
        raf_id.set_value(first_id);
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
        <div
            style="display:flex;flex-direction:column;align-items:center;justify-content:center;"
            role="meter"
            aria-label="Release readiness score"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={move || clamped().to_string()}
            aria-valuetext={move || format!("{}% — {}", clamped(), status_text())}
        >
            <svg viewBox="0 0 220 128" style="width:100%;max-width:230px;overflow:visible;" aria-hidden="true">
                <path
                    d="M 26 110 A 84 84 0 0 1 194 110"
                    fill="none"
                    stroke="var(--fill)"
                    stroke-width="10"
                    stroke-linecap="round"
                />
                <path
                    class="gauge-arc"
                    d="M 26 110 A 84 84 0 0 1 194 110"
                    fill="none"
                    stroke=color
                    stroke-width="10"
                    stroke-linecap="round"
                    stroke-dasharray="263.89"
                    stroke-dashoffset={move || format!("{:.2}", dash_offset())}
                />
                <text
                    x="110"
                    y="92"
                    text-anchor="middle"
                    class="tabular"
                    style="font-size:38px;font-weight:500;letter-spacing:-0.025em;fill:var(--label);"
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
    release_name: ReadSignal<String>,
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
            .find(|a| !done.contains(&a.id))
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
                            <span style="font-size:13.5px;font-weight:500;">
                                {format!("Release {} cleared", release_name.get())}
                            </span>
                            <span class="t-meta mono tabular">{format!("{}%", readiness_score.get())}</span>
                        </div>
                        <button
                            type="button"
                            class="btn btn-ghost btn-sm"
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
                    let rid = act.risk_id.clone();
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
                                type="button"
                                class="btn btn-ghost btn-sm"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_trace_risk.run(rid.clone());
                                }
                            >
                                "Trace"
                            </button>
                            <button
                                type="button"
                                class="btn btn-primary btn-sm"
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
                            type="button"
                            class="btn btn-primary btn-sm"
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

    let measure_timer = StoredValue::new_local(None::<i32>);
    let timer_cb: StoredValue<Rc<RefCell<Option<Closure<dyn FnMut()>>>>, LocalStorage> =
        StoredValue::new_local(Rc::new(RefCell::new(None)));
    let resize_cb: StoredValue<Option<Closure<dyn FnMut()>>, LocalStorage> =
        StoredValue::new_local(None);

    // Reusable resize listener, cleaned up on unmount (zero Closure::forget)
    Effect::new(move |_| {
        let Some(win) = web_sys::window() else {
            return;
        };
        let cb = Closure::<dyn FnMut()>::new(move || {
            measure_active();
        });
        let _ = win.add_event_listener_with_callback("resize", cb.as_ref().unchecked_ref());
        resize_cb.set_value(Some(cb));
    });

    on_cleanup(move || {
        if let Some(win) = web_sys::window() {
            if let Some(id) = measure_timer.get_value() {
                win.clear_timeout_with_handle(id);
            }
            resize_cb.update_value(|slot| {
                if let Some(cb) = slot.take() {
                    let _ = win.remove_event_listener_with_callback(
                        "resize",
                        cb.as_ref().unchecked_ref(),
                    );
                }
            });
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
            // Wait for 240ms sidebar width transition + layout settle (zero Closure::forget)
            let cb_slot = timer_cb.get_value();
            let cb = Closure::<dyn FnMut()>::new(move || {
                measure_active();
            });
            let next_id = win
                .set_timeout_with_callback_and_timeout_and_arguments_0(
                    cb.as_ref().unchecked_ref(),
                    280,
                )
                .ok();
            *cb_slot.borrow_mut() = Some(cb);
            measure_timer.set_value(next_id);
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
                    type="button"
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
                    type="button"
                    class="icon-btn"
                    title="Toggle sidebar"
                    aria-label="Toggle sidebar"
                    aria-expanded={move || (!collapsed.get()).to_string()}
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
                    class:is-ready=move || pill_ready.get()
                    aria-hidden="true"
                    style={move || format!(
                        "transform: translate3d(0, {:.1}px, 0); height: {:.1}px;",
                        pill_y.get(),
                        pill_h.get(),
                    )}
                ></div>
                <div
                    class="sidebar-active-rail"
                    class:is-ready=move || pill_ready.get()
                    aria-hidden="true"
                    style={move || {
                        let rail_h = 20.0;
                        let rail_y = pill_y.get() + (pill_h.get() - rail_h) / 2.0;
                        format!("transform: translate3d(0, {:.1}px, 0); height: {:.1}px;", rail_y, rail_h)
                    }}
                ></div>

                <div class="nav-group">
                    <button
                        type="button"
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
                                        type="button"
                                        class="nav-item"
                                        aria-current={move || is_active.get().then_some("page")}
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
    pending_count: Signal<usize>,
    on_select: Callback<ScreenId>,
    on_go_landing: Callback<()>,
    sound_enabled: ReadSignal<bool>,
) -> impl IntoView {
    let nav_ref = NodeRef::<leptos::html::Nav>::new();

    Effect::new(move |_| {
        let _ = active.get();
        if let Some(nav) = nav_ref.get() {
            let elem: &web_sys::Element = nav.as_ref();
            if let Ok(Some(cur)) = elem.query_selector(".tab-btn[aria-current=\"page\"]") {
                let nav_rect = elem.get_bounding_client_rect();
                let item_rect = cur.get_bounding_client_rect();
                let delta = (item_rect.left() - nav_rect.left())
                    - (nav_rect.width() / 2.0)
                    + (item_rect.width() / 2.0);
                let next_scroll = (elem.scroll_left() as f64 + delta).max(0.0);
                elem.set_scroll_left(next_scroll as i32);
            }
        }
    });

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
        <nav class="mobile-tabbar apple-glass" aria-label="Navigation" node_ref=nav_ref>
            <button
                type="button"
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
                        type="button"
                        class="tab-btn"
                        aria-current={move || is_active.get().then_some("page")}
                        on:click=move |_| {
                            play_sound(SoundEffect::Tab, sound_enabled.get());
                            on_select.run(id);
                        }
                    >
                        <LineIcon kind=icon />
                        <span>{label}</span>
                        {if id == ScreenId::Actions {
                            view! {
                                <Show when=move || { pending_count.get() > 0 } fallback=|| ()>
                                    <span class="tab-badge" aria-label="pending actions">
                                        {move || pending_count.get()}
                                    </span>
                                </Show>
                            }.into_any()
                        } else {
                            ().into_any()
                        }}
                    </button>
                }
            }).collect_view()}
        </nav>
    }
}

#[component]
pub fn ApprovalModal(
    action: Signal<Option<RecommendedAction>>,
    mcp_status: ReadSignal<McpStatus>,
    sandbox_mode: ReadSignal<bool>,
    on_toast: Callback<(ToastTone, String)>,
    on_close: Callback<()>,
    on_confirm: Callback<RecommendedAction>,
) -> impl IntoView {
    let sheet_ref = NodeRef::<leptos::html::Div>::new();
    let prev_focus = StoredValue::new_local(None::<web_sys::HtmlElement>);

    Effect::new(move |_| {
        if action.get().is_some() {
            prev_focus.set_value(capture_active_element());
            if let Some(sheet) = sheet_ref.get() {
                focus_first_in(sheet.as_ref());
            }
        } else {
            let prev = prev_focus.get_value();
            prev_focus.set_value(None);
            restore_focus(&prev);
        }
    });

    view! {
        <Show when=move || action.get().is_some() fallback=|| ()>
            {move || {
                let Some(act) = action.get() else {
                    return ().into_any();
                };
                let act_confirm = act.clone();
                let payload_for_copy = act.payload_json.clone();
                let (mode_label, mode_cls) = match mcp_status.get() {
                    McpStatus::Connected { mode, .. } if mode == "LIVE_ATLASSIAN_CLOUD" => {
                        ("Live MCP", "badge badge-orange")
                    }
                    McpStatus::Connected { .. } => ("MCP sandbox", "badge badge-blue"),
                    _ if sandbox_mode.get() => ("Local dry-run", "badge badge-neutral"),
                    _ => ("Local apply", "badge badge-neutral"),
                };
                view! {
                    <div
                        class="modal-backdrop"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="approval-modal-title"
                        on:click=move |_| on_close.run(())
                        on:keydown=move |ev| {
                            if let Some(sheet) = sheet_ref.get() {
                                trap_tab_key(&ev, sheet.as_ref());
                            }
                        }
                    >
                        <div
                            class="modal-sheet anim-sheet"
                            node_ref=sheet_ref
                            on:click=move |ev| ev.stop_propagation()
                        >
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                                <h3 id="approval-modal-title" class="t-title-2">{act.title}</h3>
                                <div style="display:flex;align-items:center;gap:6px;">
                                    <span class=mode_cls>{mode_label}</span>
                                    <span class="badge badge-green">{act.delta}</span>
                                </div>
                            </div>

                            <div class="inner-card" style="margin-top:16px;">
                                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
                                    <div class="t-meta">
                                        {format!("{} · {}", act.target, act.channel)}
                                    </div>
                                    <button
                                        type="button"
                                        class="btn btn-ghost btn-xs"
                                        on:click=move |_| {
                                            copy_text_with_toast(&payload_for_copy, "Payload JSON copied", on_toast);
                                        }
                                    >
                                        <LineIcon kind=IconKind::Copy />
                                        <span>"Copy JSON"</span>
                                    </button>
                                </div>
                                <pre style="margin:0;font-family:var(--font-mono);font-size:12px;color:var(--label);overflow-x:auto;line-height:1.5;">
                                    {act.payload_json}
                                </pre>
                            </div>

                            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:20px;">
                                <button type="button" class="btn btn-secondary" on:click=move |_| on_close.run(())>
                                    "Cancel"
                                </button>
                                <button
                                    type="button"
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
            type="button"
            class="btn btn-secondary"
            style="height:30px;padding:0 10px;border-radius:var(--r-pill);font-size:12px;gap:6px;"
            title={move || match status.get() {
                McpStatus::Error(err) => format!("MCP error: {}", err),
                McpStatus::Connected { mode, site_url, .. } => format!("{} · {}", mode, site_url),
                McpStatus::Connecting => "Connecting to MCP server".to_string(),
                McpStatus::Disconnected => "Connect MCP server".to_string(),
            }}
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
    on_toast: Callback<(ToastTone, String)>,
    on_connect: Callback<()>,
    on_disconnect: Callback<()>,
) -> impl IntoView {
    let sheet_ref = NodeRef::<leptos::html::Div>::new();
    let prev_focus = StoredValue::new_local(None::<web_sys::HtmlElement>);

    Effect::new(move |_| {
        if open.get() {
            prev_focus.set_value(capture_active_element());
            if let Some(sheet) = sheet_ref.get() {
                focus_first_in(sheet.as_ref());
            }
        } else {
            let prev = prev_focus.get_value();
            prev_focus.set_value(None);
            restore_focus(&prev);
        }
    });

    let origin_snippet = move || {
        let origin = web_sys::window()
            .and_then(|w| w.location().origin().ok())
            .filter(|o| !o.is_empty() && o != "null")
            .unwrap_or_else(|| "https://ig-arch07.vercel.app".to_string());
        format!(
            "cd mcp-server && MCP_TRANSPORT=sse \\\n  MCP_ALLOWED_ORIGIN={} \\\n  node dist/index.js",
            origin
        )
    };

    view! {
        <Show when=move || open.get() fallback=|| ()>
            <div
                class="modal-backdrop"
                role="dialog"
                aria-modal="true"
                aria-labelledby="mcp-modal-title"
                on:click=move |_| set_open.set(false)
                on:keydown=move |ev| {
                    if let Some(sheet) = sheet_ref.get() {
                        trap_tab_key(&ev, sheet.as_ref());
                    }
                }
            >
                <div
                    class="modal-sheet anim-sheet"
                    style="max-width:520px;"
                    node_ref=sheet_ref
                    on:click=move |ev| ev.stop_propagation()
                >
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                        <h3 id="mcp-modal-title" class="t-title-2">"MCP server connection"</h3>
                        <button
                            type="button"
                            class="btn btn-ghost btn-xs"
                            aria-label="Close MCP modal"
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
                                    <div
                                        class="inner-card"
                                        role="status"
                                        style=if is_live {
                                            "margin-top:14px;background:var(--green-tint);border-color:transparent;"
                                        } else {
                                            "margin-top:14px;background:var(--orange-tint);border-color:transparent;"
                                        }
                                    >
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
                                <div
                                    class="inner-card"
                                    role="alert"
                                    style="margin-top:14px;background:var(--red-tint);color:var(--red-text);font-size:13px;border-color:transparent;"
                                >
                                    {err}
                                </div>
                            }.into_any(),
                            McpStatus::Connecting => view! {
                                <div class="t-meta" role="status" style="margin-top:14px;">"Connecting to MCP server..."</div>
                            }.into_any(),
                            McpStatus::Disconnected => {
                                let snip = origin_snippet();
                                let snip_copy = snip.clone();
                                view! {
                                    <div class="inner-card" style="margin-top:14px;">
                                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
                                            <span class="t-meta">"Start local MCP bridge"</span>
                                            <button
                                                type="button"
                                                class="btn btn-ghost btn-xs"
                                                on:click=move |_| {
                                                    copy_text_with_toast(&snip_copy, "Bridge command copied", on_toast);
                                                }
                                            >
                                                <LineIcon kind=IconKind::Copy />
                                                <span>"Copy"</span>
                                            </button>
                                        </div>
                                        <pre style="margin:0;font-family:var(--font-mono);font-size:11px;color:var(--label-2);overflow-x:auto;line-height:1.45;">
                                            {snip}
                                        </pre>
                                    </div>
                                }.into_any()
                            }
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

// ==========================================================================
// CommandPalette — Full arrow-key navigation + ARIA listbox + utility commands
// ==========================================================================

#[derive(Clone)]
enum PaletteCmd {
    GoLanding,
    GoScreen(ScreenId),
    OpenRisk(String),
    ApproveAction(RecommendedAction),
    OpenMcp,
    ToggleTheme,
    ToggleSound,
    Reset,
}

#[derive(Clone)]
struct PaletteEntry {
    label: String,
    badge: String,
    code: Option<String>,
    green_badge: bool,
    cmd: PaletteCmd,
}

#[component]
pub fn CommandPalette(
    open: ReadSignal<bool>,
    set_open: WriteSignal<bool>,
    risks: ReadSignal<Vec<RiskItem>>,
    actions: ReadSignal<Vec<RecommendedAction>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    sound_enabled: ReadSignal<bool>,
    is_light: Signal<bool>,
    on_go_landing: Callback<()>,
    on_select_screen: Callback<ScreenId>,
    on_select_risk: Callback<String>,
    on_request_approve: Callback<RecommendedAction>,
    on_open_mcp: Callback<()>,
    on_toggle_theme: Callback<()>,
    on_toggle_sound: Callback<()>,
    on_reset: Callback<()>,
) -> impl IntoView {
    let (query, set_query) = signal(String::new());
    let (active_idx, set_active_idx) = signal(0usize);
    let input_ref = NodeRef::<leptos::html::Input>::new();
    let sheet_ref = NodeRef::<leptos::html::Div>::new();
    let prev_focus = StoredValue::new_local(None::<web_sys::HtmlElement>);

    Effect::new(move |_| {
        if open.get() {
            prev_focus.set_value(capture_active_element());
            let _ = set_query.try_set(String::new());
            let _ = set_active_idx.try_set(0);
            if let Some(el) = input_ref.get() {
                let _ = el.focus();
            }
        } else {
            let prev = prev_focus.get_value();
            prev_focus.set_value(None);
            restore_focus(&prev);
        }
    });

    let entries = Signal::derive(move || {
        let q = query.get().to_lowercase();
        let mut list: Vec<PaletteEntry> = Vec::new();
        let pages = [
            ("Landing", PaletteCmd::GoLanding),
            ("Overview", PaletteCmd::GoScreen(ScreenId::Overview)),
            ("Risks", PaletteCmd::GoScreen(ScreenId::Risks)),
            ("Topology", PaletteCmd::GoScreen(ScreenId::Graph)),
            ("Release gate", PaletteCmd::GoScreen(ScreenId::Readiness)),
            ("Trace", PaletteCmd::GoScreen(ScreenId::Investigator)),
            ("Decisions", PaletteCmd::GoScreen(ScreenId::Decisions)),
            ("Actions", PaletteCmd::GoScreen(ScreenId::Actions)),
            ("Settings", PaletteCmd::GoScreen(ScreenId::Settings)),
        ];
        for (label, cmd) in pages {
            if q.is_empty() || label.to_lowercase().contains(&q) {
                list.push(PaletteEntry {
                    label: label.to_string(),
                    badge: "Page".to_string(),
                    code: None,
                    green_badge: false,
                    cmd,
                });
            }
        }
        for r in risks.get() {
            if q.is_empty()
                || r.ticket.to_lowercase().contains(&q)
                || r.title.to_lowercase().contains(&q)
            {
                list.push(PaletteEntry {
                    label: r.title,
                    badge: "Risk".to_string(),
                    code: Some(r.ticket),
                    green_badge: false,
                    cmd: PaletteCmd::OpenRisk(r.id),
                });
            }
        }
        let done = completed_action_ids.get();
        for a in actions.get() {
            if !done.contains(&a.id) && (q.is_empty() || a.title.to_lowercase().contains(&q)) {
                list.push(PaletteEntry {
                    label: a.title.clone(),
                    badge: a.delta.clone(),
                    code: None,
                    green_badge: true,
                    cmd: PaletteCmd::ApproveAction(a),
                });
            }
        }
        let theme_lbl = if is_light.get() { "Switch to dark theme" } else { "Switch to light theme" };
        let sound_lbl = if sound_enabled.get() { "Mute tactile audio" } else { "Enable tactile audio" };
        for (label, badge, cmd) in [
            ("Connect MCP server", "MCP", PaletteCmd::OpenMcp),
            (theme_lbl, "Theme", PaletteCmd::ToggleTheme),
            (sound_lbl, "Audio", PaletteCmd::ToggleSound),
            ("Reset simulation state", "System", PaletteCmd::Reset),
        ] {
            if q.is_empty()
                || label.to_lowercase().contains(&q)
                || badge.to_lowercase().contains(&q)
            {
                list.push(PaletteEntry {
                    label: label.to_string(),
                    badge: badge.to_string(),
                    code: None,
                    green_badge: false,
                    cmd,
                });
            }
        }
        list
    });

    let run_cmd = move |cmd: PaletteCmd| {
        set_query.set(String::new());
        set_open.set(false);
        match cmd {
            PaletteCmd::GoLanding => {
                play_sound(SoundEffect::Tab, sound_enabled.get_untracked());
                on_go_landing.run(());
            }
            PaletteCmd::GoScreen(s) => {
                play_sound(SoundEffect::Tab, sound_enabled.get_untracked());
                on_select_screen.run(s);
            }
            PaletteCmd::OpenRisk(rid) => {
                play_sound(SoundEffect::Click, sound_enabled.get_untracked());
                on_select_risk.run(rid);
                on_select_screen.run(ScreenId::Risks);
            }
            PaletteCmd::ApproveAction(act) => {
                play_sound(SoundEffect::Click, sound_enabled.get_untracked());
                on_request_approve.run(act);
            }
            PaletteCmd::OpenMcp => {
                play_sound(SoundEffect::Click, sound_enabled.get_untracked());
                on_open_mcp.run(());
            }
            PaletteCmd::ToggleTheme => {
                on_toggle_theme.run(());
            }
            PaletteCmd::ToggleSound => {
                on_toggle_sound.run(());
            }
            PaletteCmd::Reset => {
                play_sound(SoundEffect::Click, sound_enabled.get_untracked());
                on_reset.run(());
            }
        }
    };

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
                on:keydown=move |ev| {
                    if let Some(sheet) = sheet_ref.get() {
                        trap_tab_key(&ev, sheet.as_ref());
                    }
                    let count = entries.get_untracked().len();
                    match ev.key().as_str() {
                        "ArrowDown" if count > 0 => {
                            ev.prevent_default();
                            set_active_idx.update(|i| *i = (*i + 1) % count);
                        }
                        "ArrowUp" if count > 0 => {
                            ev.prevent_default();
                            set_active_idx.update(|i| *i = if *i == 0 { count - 1 } else { *i - 1 });
                        }
                        "Home" if count > 0 => {
                            ev.prevent_default();
                            set_active_idx.set(0);
                        }
                        "End" if count > 0 => {
                            ev.prevent_default();
                            set_active_idx.set(count - 1);
                        }
                        "Enter" if count > 0 => {
                            let idx = active_idx.get_untracked().min(count - 1);
                            if let Some(entry) = entries.get_untracked().into_iter().nth(idx) {
                                ev.prevent_default();
                                run_cmd(entry.cmd);
                            }
                        }
                        _ => {}
                    }
                }
            >
                <div
                    class="modal-sheet anim-sheet"
                    style="padding:16px;max-width:520px;"
                    node_ref=sheet_ref
                    on:click=move |ev| ev.stop_propagation()
                >
                    <div style="display:flex;align-items:center;gap:10px;padding-bottom:12px;border-bottom:0.5px solid var(--separator);">
                        <LineIcon kind=IconKind::Search />
                        <input
                            class="input-field"
                            style="flex:1;border:0;background:transparent;padding:0;height:32px;"
                            type="search"
                            aria-label="Search commands"
                            placeholder="Jump to page, risk, or fix"
                            node_ref=input_ref
                            prop:value=move || query.get()
                            on:input=move |ev| {
                                set_query.set(event_target_value(&ev));
                                set_active_idx.set(0);
                            }
                        />
                        <button
                            type="button"
                            class="btn btn-ghost btn-xs"
                            aria-label="Close command palette"
                            on:click=move |_| {
                                set_query.set(String::new());
                                set_open.set(false);
                            }
                        >
                            "Esc"
                        </button>
                    </div>

                    <div
                        class="apple-list"
                        role="listbox"
                        aria-label="Commands"
                        style="margin-top:12px;max-height:340px;overflow-y:auto;background:var(--bg-grouped);"
                    >
                        {move || {
                            let items = entries.get();
                            if items.is_empty() {
                                return view! {
                                    <EmptyState
                                        title="No matching commands"
                                        description="Try searching for Overview, Risks, MCP, or Theme."
                                    />
                                }.into_any();
                            }
                            let cur = active_idx.get().min(items.len() - 1);
                            items.into_iter().enumerate().map(|(i, entry)| {
                                let is_sel = i == cur;
                                let cmd = entry.cmd.clone();
                                view! {
                                    <button
                                        type="button"
                                        role="option"
                                        class="apple-list-row"
                                        aria-selected=is_sel.to_string()
                                        on:mouseenter=move |_| set_active_idx.set(i)
                                        on:click=move |_| run_cmd(cmd.clone())
                                    >
                                        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                                            {entry.code.map(|c| view! {
                                                <span class="t-meta mono" style="color:var(--accent-text);flex-shrink:0;">{c}</span>
                                            })}
                                            <span style="font-size:13.5px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                                                {entry.label}
                                            </span>
                                        </div>
                                        {if entry.green_badge {
                                            view! { <span class="badge badge-green">{entry.badge}</span> }.into_any()
                                        } else {
                                            view! { <span class="t-meta">{entry.badge}</span> }.into_any()
                                        }}
                                    </button>
                                }
                            }).collect_view().into_any()
                        }}
                    </div>

                    <div class="t-meta" style="display:flex;align-items:center;justify-content:space-between;margin-top:10px;padding:0 4px;">
                        <span>"↑↓ Navigate · ↵ Select"</span>
                        <span>"Esc Close"</span>
                    </div>
                </div>
            </div>
        </Show>
    }
}
