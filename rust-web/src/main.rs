mod audio;
mod components;
mod data;
mod views;

use leptos::prelude::*;

use crate::audio::{play_sound, SoundEffect};
use crate::components::{ApprovalModal, MobileTabBar, NavSidebar};
use crate::data::{
    initial_actions, initial_audit_logs, initial_risks, AuditEntry, RecommendedAction, ScreenId,
};
use crate::views::cockpit::CockpitView;
use crate::views::landing::LandingPage;

#[component]
fn App() -> impl IntoView {
    let (show_landing, set_show_landing) = signal(true);
    let (active_screen, set_active_screen) = signal(ScreenId::Overview);
    let (sidebar_collapsed, set_sidebar_collapsed) = signal(false);
    let (sound_enabled, set_sound_enabled) = signal(true);
    let (sandbox_mode, set_sandbox_mode) = signal(true);

    let (risks, _set_risks) = signal(initial_risks());
    let (selected_risk_id, set_selected_risk_id) = signal("r1".to_string());
    let (actions, _set_actions) = signal(initial_actions());
    let (completed_action_ids, set_completed_action_ids) = signal(Vec::<String>::new());
    let (audit_logs, set_audit_logs) = signal(initial_audit_logs());
    let (pending_modal_action, set_pending_modal_action) = signal::<Option<RecommendedAction>>(None);

    let pending_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        actions.get().iter().filter(|a| !done.contains(&a.id.to_string())).count()
    });

    let readiness_score = Signal::derive(move || {
        let done = completed_action_ids.get();
        let mut score = 61;
        if done.contains(&"act-1".to_string()) {
            score += 14;
        }
        if done.contains(&"act-2".to_string()) {
            score += 11;
        }
        if done.contains(&"act-3".to_string()) {
            score += 7;
        }
        if done.contains(&"act-4".to_string()) {
            score += 4;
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
                    timestamp: "Just now",
                    actor: if sandbox_mode.get() { "Sandbox Operator" } else { "Release Lead" },
                    action: format!("Executed: {}", act.title),
                    target: act.target.to_string(),
                    outcome: "Verified",
                },
            );
        });
        set_pending_modal_action.set(None);
    });

    view! {
        <Show
            when=move || !show_landing.get()
            fallback=move || {
                view! {
                    <LandingPage
                        on_enter_cockpit=Callback::new(move |_| set_show_landing.set(false))
                        sound_enabled=sound_enabled
                        set_sound_enabled=set_sound_enabled
                    />
                }
            }
        >
            <div class="shell">
                <NavSidebar
                    active=active_screen
                    set_active=set_active_screen
                    collapsed=sidebar_collapsed
                    set_collapsed=set_sidebar_collapsed
                    sound_enabled=sound_enabled
                    pending_count=pending_count
                    on_go_landing=Callback::new(move |_| set_show_landing.set(true))
                />

                <div class="main-col">
                    <header class="toolbar apple-glass-bar">
                        <div>
                            <h1 style="margin:0;font-size:17px;font-weight:700;letter-spacing:-0.015em;">
                                {move || active_screen.get().title()}
                            </h1>
                            <div class="t-sub">{move || active_screen.get().subtitle()}</div>
                        </div>

                        <div style="display:flex;align-items:center;gap:8px;">
                            <span class="badge badge-blue">
                                {move || format!("Readiness {}%", readiness_score.get())}
                            </span>
                            <button
                                class="btn btn-secondary"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    set_show_landing.set(true);
                                }
                            >
                                "Overview Page"
                            </button>
                        </div>
                    </header>

                    <main class="content-scroll">
                        <div class="container">
                            <CockpitView
                                screen=active_screen
                                set_screen=set_active_screen
                                risks=risks
                                selected_risk_id=selected_risk_id
                                set_selected_risk_id=set_selected_risk_id
                                actions=actions
                                completed_action_ids=completed_action_ids
                                audit_logs=audit_logs
                                readiness_score=readiness_score
                                sound_enabled=sound_enabled
                                set_sound_enabled=set_sound_enabled
                                sandbox_mode=sandbox_mode
                                set_sandbox_mode=set_sandbox_mode
                                on_request_approve=Callback::new(move |act| set_pending_modal_action.set(Some(act)))
                            />
                        </div>
                    </main>
                </div>

                <MobileTabBar
                    active=active_screen
                    set_active=set_active_screen
                    sound_enabled=sound_enabled
                />

                <ApprovalModal
                    action=pending_modal_action.into()
                    on_close=Callback::new(move |_| set_pending_modal_action.set(None))
                    on_confirm=on_confirm_action
                />
            </div>
        </Show>
    }
}

fn main() {
    console_error_panic_hook::set_once();
    leptos::mount::mount_to_body(App);
}
