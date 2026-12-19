use leptos::prelude::*;
use wasm_bindgen::JsCast;

use crate::audio::{play_sound, SoundEffect};
use crate::components::{ProactiveBanner, ReadinessGauge, SeverityBadge};
use crate::data::{
    ArchDecision, AuditEntry, GraphEdge, GraphNode, RecommendedAction, RiskItem, ScreenId,
    ServiceHealth, Severity,
};
use crate::icons::{IconKind, LineIcon};
use crate::mcp::McpStatus;

#[component]
pub fn CockpitView(
    screen: ReadSignal<ScreenId>,
    on_select_screen: Callback<ScreenId>,
    on_trace_risk: Callback<String>,
    risks: ReadSignal<Vec<RiskItem>>,
    nodes: ReadSignal<Vec<GraphNode>>,
    edges: ReadSignal<Vec<GraphEdge>>,
    decisions: ReadSignal<Vec<ArchDecision>>,
    services: ReadSignal<Vec<ServiceHealth>>,
    selected_risk_id: ReadSignal<String>,
    set_selected_risk_id: WriteSignal<String>,
    actions: ReadSignal<Vec<RecommendedAction>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    what_if_ids: ReadSignal<Vec<String>>,
    set_what_if_ids: WriteSignal<Vec<String>>,
    cab_signed: ReadSignal<bool>,
    set_cab_signed: WriteSignal<bool>,
    audit_logs: ReadSignal<Vec<AuditEntry>>,
    readiness_score: Signal<i32>,
    projected_score: Signal<i32>,
    sound_enabled: ReadSignal<bool>,
    set_sound_enabled: WriteSignal<bool>,
    sandbox_mode: ReadSignal<bool>,
    set_sandbox_mode: WriteSignal<bool>,
    mcp_status: ReadSignal<McpStatus>,
    on_open_mcp: Callback<()>,
    on_request_approve: Callback<RecommendedAction>,
    on_run_all: Callback<()>,
    on_reset: Callback<()>,
) -> impl IntoView {
    view! {
        <div style="display:flex;flex-direction:column;gap:16px;">
            <ProactiveBanner
                actions=actions
                completed_action_ids=completed_action_ids
                readiness_score=readiness_score
                cab_signed=cab_signed
                sound_enabled=sound_enabled
                on_request_approve=on_request_approve
                on_select_screen=on_select_screen
                on_trace_risk=on_trace_risk
                on_reset=on_reset
            />

            {move || match screen.get() {
                ScreenId::Overview => view! {
                    <OverviewScreen
                        risks=risks
                        services=services
                        actions=actions
                        completed_action_ids=completed_action_ids
                        readiness_score=readiness_score
                        audit_logs=audit_logs
                        on_select_screen=on_select_screen
                        set_selected_risk_id=set_selected_risk_id
                        on_request_approve=on_request_approve
                        sound_enabled=sound_enabled
                    />
                }.into_any(),
                ScreenId::Risks => view! {
                    <RisksScreen
                        risks=risks
                        actions=actions
                        completed_action_ids=completed_action_ids
                        selected_risk_id=selected_risk_id
                        set_selected_risk_id=set_selected_risk_id
                        sound_enabled=sound_enabled
                        on_select_screen=on_select_screen
                        on_request_approve=on_request_approve
                        on_reset=on_reset
                    />
                }.into_any(),
                ScreenId::Graph => view! {
                    <GraphScreen
                        risks=risks
                        nodes=nodes
                        edges=edges
                        actions=actions
                        completed_action_ids=completed_action_ids
                        set_selected_risk_id=set_selected_risk_id
                        on_select_screen=on_select_screen
                        on_request_approve=on_request_approve
                        sound_enabled=sound_enabled
                    />
                }.into_any(),
                ScreenId::Readiness => view! {
                    <ReadinessScreen
                        risks=risks
                        actions=actions
                        completed_action_ids=completed_action_ids
                        what_if_ids=what_if_ids
                        set_what_if_ids=set_what_if_ids
                        cab_signed=cab_signed
                        set_cab_signed=set_cab_signed
                        projected_score=projected_score
                        sound_enabled=sound_enabled
                        on_request_approve=on_request_approve
                    />
                }.into_any(),
                ScreenId::Investigator => view! {
                    <InvestigatorScreen
                        risks=risks
                        actions=actions
                        completed_action_ids=completed_action_ids
                        selected_risk_id=selected_risk_id
                        set_selected_risk_id=set_selected_risk_id
                        on_request_approve=on_request_approve
                        sound_enabled=sound_enabled
                    />
                }.into_any(),
                ScreenId::Decisions => view! {
                    <DecisionsScreen
                        decisions=decisions
                        actions=actions
                        completed_action_ids=completed_action_ids
                        on_request_approve=on_request_approve
                        sound_enabled=sound_enabled
                    />
                }.into_any(),
                ScreenId::Actions => view! {
                    <ActionsScreen
                        actions=actions
                        completed_action_ids=completed_action_ids
                        what_if_ids=what_if_ids
                        audit_logs=audit_logs
                        sound_enabled=sound_enabled
                        on_request_approve=on_request_approve
                        on_run_all=on_run_all
                        on_reset=on_reset
                    />
                }.into_any(),
                ScreenId::Settings => view! {
                    <SettingsScreen
                        sound_enabled=sound_enabled
                        set_sound_enabled=set_sound_enabled
                        sandbox_mode=sandbox_mode
                        set_sandbox_mode=set_sandbox_mode
                        mcp_status=mcp_status
                        on_open_mcp=on_open_mcp
                        on_reset=on_reset
                    />
                }.into_any(),
            }}
        </div>
    }
}

#[component]
fn OverviewScreen(
    risks: ReadSignal<Vec<RiskItem>>,
    services: ReadSignal<Vec<ServiceHealth>>,
    actions: ReadSignal<Vec<RecommendedAction>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    readiness_score: Signal<i32>,
    audit_logs: ReadSignal<Vec<AuditEntry>>,
    on_select_screen: Callback<ScreenId>,
    set_selected_risk_id: WriteSignal<String>,
    on_request_approve: Callback<RecommendedAction>,
    sound_enabled: ReadSignal<bool>,
) -> impl IntoView {
    let crit_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        risks
            .get()
            .iter()
            .filter(|r| r.severity == Severity::Critical && !done.contains(&r.action_id.to_string()))
            .count()
    });
    let drift_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        ["act-1", "act-2"]
            .iter()
            .filter(|id| !done.contains(&id.to_string()))
            .count()
    });

    view! {
        <div class="anim-enter" style="display:flex;flex-direction:column;gap:20px;">
            <div class="grid-4">
                <div class="apple-card">
                    <div class="t-meta">"Readiness"</div>
                    <div class="t-stat" style="margin-top:8px;">{move || format!("{}%", readiness_score.get())}</div>
                    <div class="t-meta" style="margin-top:6px;">"vs 85% gate"</div>
                </div>
                <div class="apple-card">
                    <div class="t-meta">"Critical"</div>
                    <div
                        class="t-stat"
                        style="margin-top:8px;"
                        style:color={move || if crit_count.get() == 0 { "var(--green-text)" } else { "var(--red-text)" }}
                    >
                        {move || crit_count.get()}
                    </div>
                    <div class="t-meta" style="margin-top:6px;">"Tier-0 holds"</div>
                </div>
                <div class="apple-card">
                    <div class="t-meta">"ADR drift"</div>
                    <div
                        class="t-stat"
                        style="margin-top:8px;"
                        style:color={move || if drift_count.get() == 0 { "var(--green-text)" } else { "var(--orange-text)" }}
                    >
                        {move || drift_count.get()}
                    </div>
                    <div class="t-meta mono" style="margin-top:6px;">"014 · 019"</div>
                </div>
                <div class="apple-card">
                    <div class="t-meta">"Edge p99"</div>
                    <div class="t-stat" style="margin-top:8px;">"42 ms"</div>
                    <div class="t-meta" style="margin-top:6px;">"Last 15m"</div>
                </div>
            </div>

            <div class="grid-split">
                <div class="apple-card" style="display:flex;flex-direction:column;justify-content:space-between;">
                    <div style="display:flex;align-items:center;justify-content:space-between;">
                        <span class="t-headline">"Blockers"</span>
                        <button
                            class="btn btn-ghost"
                            style="height:28px;padding:0 8px;font-size:12px;"
                            on:click=move |_| {
                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                on_select_screen.run(ScreenId::Risks);
                            }
                        >
                            <span>"All"</span>
                            <LineIcon kind=IconKind::ArrowRight />
                        </button>
                    </div>

                    <div class="apple-list" style="margin-top:12px;border:0;box-shadow:none;">
                        <For
                            each=move || risks.get()
                            key=|r| format!("{}|{}|{}|{}|{}|{}", r.id, r.ticket, r.title, r.service, r.score, r.impact_delta)
                            children=move |risk| {
                                let rid = risk.id.clone();
                                let aid = risk.action_id.clone();
                                let is_done = Signal::derive(move || completed_action_ids.get().contains(&aid));
                                view! {
                                    <button
                                        class="apple-list-row"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                            set_selected_risk_id.set(rid.clone());
                                            on_select_screen.run(ScreenId::Risks);
                                        }
                                    >
                                        <div style="min-width:0;padding-right:12px;">
                                            <div style="display:flex;align-items:center;gap:8px;">
                                                <span class="t-meta mono" style="color:var(--accent-text);">{risk.ticket}</span>
                                                <span
                                                    style="font-size:13.5px;font-weight:500;"
                                                    style:text-decoration={move || if is_done.get() { "line-through" } else { "none" }}
                                                    style:opacity={move || if is_done.get() { "0.6" } else { "1" }}
                                                >
                                                    {risk.title}
                                                </span>
                                            </div>
                                            <div class="t-meta" style="margin-top:2px;">{risk.service}</div>
                                        </div>
                                        <div style="display:flex;align-items:center;gap:8px;">
                                            <Show
                                                when=move || !is_done.get()
                                                fallback=|| view! { <span class="badge badge-green">"Resolved"</span> }
                                            >
                                                <SeverityBadge severity=risk.severity />
                                            </Show>
                                            <LineIcon kind=IconKind::ChevronRight />
                                        </div>
                                    </button>
                                }
                            }
                        />
                    </div>
                </div>

                <div class="apple-card" style="display:flex;flex-direction:column;justify-content:space-between;align-items:center;">
                    <div style="width:100%;display:flex;align-items:center;justify-content:space-between;">
                        <span class="t-headline">"Release 2.8.0"</span>
                        <span class="t-meta mono">"CAB"</span>
                    </div>
                    <ReadinessGauge score=readiness_score />
                    <button
                        class="btn btn-primary"
                        style="width:100%;margin-top:12px;"
                        on:click=move |_| {
                            play_sound(SoundEffect::Tab, sound_enabled.get());
                            on_select_screen.run(ScreenId::Readiness);
                        }
                    >
                        "Open gate"
                    </button>
                </div>
            </div>

            <div class="grid-2">
                <div class="apple-card">
                    <div class="t-headline" style="margin-bottom:12px;">"Services"</div>
                    <div class="apple-list" style="border:0;box-shadow:none;">
                        <For
                            each=move || services.get()
                            key=|s| format!("{}|{}|{}|{}", s.name, s.latency_ms, s.readiness, s.status)
                            children=move |svc| {
                                let act_opt = svc.action_id.clone();
                                let act_click = svc.action_id.clone();
                                let base_badge = if svc.readiness >= 90 { "badge badge-green" } else if svc.readiness >= 80 { "badge badge-orange" } else { "badge badge-red" };
                                view! {
                                    <button
                                        class="apple-list-row"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                            if let Some(aid) = &act_click {
                                                if !completed_action_ids.get().contains(aid) {
                                                    if let Some(act) = actions.get().into_iter().find(|a| &a.id == aid) {
                                                        on_request_approve.run(act);
                                                        return;
                                                    }
                                                }
                                            }
                                            on_select_screen.run(ScreenId::Graph);
                                        }
                                    >
                                        <div>
                                            <div style="font-size:13.5px;font-weight:500;">{svc.name.clone()}</div>
                                            <div class="t-meta mono">{format!("{} ms · {}", svc.latency_ms, svc.error_rate)}</div>
                                        </div>
                                        <div style="display:flex;align-items:center;gap:6px;">
                                            {move || {
                                                let fixed = act_opt.as_ref().map(|id| completed_action_ids.get().contains(id)).unwrap_or(false);
                                                if fixed {
                                                    view! { <span class="badge badge-green">"99% · Pass"</span> }.into_any()
                                                } else {
                                                    view! { <span class=base_badge>{format!("{}% · {}", svc.readiness, svc.status)}</span> }.into_any()
                                                }
                                            }}
                                            <LineIcon kind=IconKind::ChevronRight />
                                        </div>
                                    </button>
                                }
                            }
                        />
                    </div>
                </div>

                <div class="apple-card">
                    <div class="t-headline" style="margin-bottom:12px;">"Audit log"</div>
                    <div class="apple-list" style="border:0;box-shadow:none;">
                        <For
                            each=move || audit_logs.get()
                            key=|log| format!("{}|{}|{}|{}|{}", log.id, log.timestamp, log.target, log.outcome, log.action)
                            children=move |log| {
                                view! {
                                    <button
                                        class="apple-list-row"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            on_select_screen.run(ScreenId::Actions);
                                        }
                                    >
                                        <div>
                                            <div style="font-size:13.5px;font-weight:500;">{log.action}</div>
                                            <div class="t-meta mono">{format!("{} · {}", log.timestamp, log.target)}</div>
                                        </div>
                                        <span class="badge badge-neutral">{log.outcome}</span>
                                    </button>
                                }
                            }
                        />
                    </div>
                </div>
            </div>
        </div>
    }
}

#[component]
fn RisksScreen(
    risks: ReadSignal<Vec<RiskItem>>,
    actions: ReadSignal<Vec<RecommendedAction>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    selected_risk_id: ReadSignal<String>,
    set_selected_risk_id: WriteSignal<String>,
    sound_enabled: ReadSignal<bool>,
    on_select_screen: Callback<ScreenId>,
    on_request_approve: Callback<RecommendedAction>,
    on_reset: Callback<()>,
) -> impl IntoView {
    let (filter, set_filter) = signal("All".to_string());
    let (query, set_query) = signal(String::new());

    let filtered_risks = Signal::derive(move || {
        let f = filter.get();
        let q = query.get().to_lowercase();
        let done = completed_action_ids.get();
        risks
            .get()
            .into_iter()
            .filter(|r| {
                let is_done = done.contains(&r.action_id.to_string());
                let matches_sev = match f.as_str() {
                    "Critical" => r.severity == Severity::Critical && !is_done,
                    "Open" => !is_done,
                    _ => true,
                };
                let matches_q = q.is_empty()
                    || r.title.to_lowercase().contains(&q)
                    || r.ticket.to_lowercase().contains(&q)
                    || r.service.to_lowercase().contains(&q);
                matches_sev && matches_q
            })
            .collect::<Vec<_>>()
    });

    let active_risk = Signal::derive(move || {
        let all = risks.get();
        let target = selected_risk_id.get();
        all.iter().find(|r| r.id == target).cloned().or_else(|| all.into_iter().next())
    });

    view! {
        <div class="anim-enter" style="display:flex;flex-direction:column;gap:16px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                <div class="apple-segmented">
                    {["All", "Open", "Critical"].into_iter().map(|key| {
                        let k = key.to_string();
                        let k_click = k.clone();
                        view! {
                            <button
                                aria-pressed={move || (filter.get() == k).to_string()}
                                on:click=move |_| {
                                    play_sound(SoundEffect::Click, sound_enabled.get());
                                    set_filter.set(k_click.clone());
                                }
                            >
                                {key}
                            </button>
                        }
                    }).collect_view()}
                </div>

                <input
                    class="input-field"
                    style="width:220px;"
                    type="search"
                    placeholder="Search"
                    aria-label="Search risks"
                    prop:value=move || query.get()
                    on:input=move |ev| set_query.set(event_target_value(&ev))
                />
            </div>

            <div class="grid-split">
                <div class="apple-list">
                    <Show
                        when={move || !filtered_risks.get().is_empty()}
                        fallback=move || view! {
                            <div class="apple-list-row" style="flex-direction:column;align-items:center;padding:32px 16px;gap:10px;">
                                <span class="t-sub">"No matching risks"</span>
                                <div style="display:flex;gap:8px;">
                                    <button
                                        class="btn btn-secondary"
                                        style="height:30px;padding:0 12px;font-size:12px;"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                            set_filter.set("All".to_string());
                                            set_query.set(String::new());
                                        }
                                    >
                                        "Show all"
                                    </button>
                                    <button
                                        class="btn btn-ghost"
                                        style="height:30px;padding:0 12px;font-size:12px;"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                            on_reset.run(());
                                        }
                                    >
                                        "Reset"
                                    </button>
                                </div>
                            </div>
                        }
                    >
                        <For
                            each=move || filtered_risks.get()
                            key=|r| format!("{}|{}|{}|{}|{}|{}", r.id, r.ticket, r.title, r.service, r.score, r.impact_delta)
                            children=move |risk| {
                                let rid = risk.id.clone();
                                let rid_cmp = rid.clone();
                                let aid = risk.action_id.clone();
                                let is_done = Signal::derive(move || completed_action_ids.get().contains(&aid));
                                view! {
                                    <button
                                        class="apple-list-row"
                                        aria-selected={move || (selected_risk_id.get() == rid_cmp).to_string()}
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                            set_selected_risk_id.set(rid.clone());
                                        }
                                    >
                                        <div>
                                            <div style="display:flex;align-items:center;gap:8px;">
                                                <span class="t-meta mono" style="color:var(--accent-text);">{risk.ticket}</span>
                                                <Show
                                                    when=move || !is_done.get()
                                                    fallback=|| view! { <span class="badge badge-green">"Resolved"</span> }
                                                >
                                                    <SeverityBadge severity=risk.severity />
                                                </Show>
                                            </div>
                                            <div style="font-size:13.5px;font-weight:500;margin-top:4px;">{risk.title}</div>
                                            <div class="t-meta" style="margin-top:2px;">{format!("{} · Score {}", risk.service, risk.score)}</div>
                                        </div>
                                    </button>
                                }
                            }
                        />
                    </Show>
                </div>

                <div class="apple-card">
                    {move || match active_risk.get() {
                        Some(r) => {
                            let aid = r.action_id.to_string();
                            let is_done = completed_action_ids.get().contains(&aid);
                            let linked_action = actions.get().into_iter().find(|a| a.id == r.action_id);
                            view! {
                                <div>
                                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                                        <span class="t-meta mono" style="color:var(--accent-text);">
                                            {format!("{} · {}", r.ticket, r.owner)}
                                        </span>
                                        {if is_done {
                                            view! { <span class="badge badge-green">"Resolved"</span> }.into_any()
                                        } else {
                                            view! { <SeverityBadge severity=r.severity /> }.into_any()
                                        }}
                                    </div>
                                    <h2 class="t-title-2" style="margin-top:8px;">{r.title}</h2>

                                    <div class="apple-list" style="margin-top:16px;background:var(--bg-grouped);">
                                        <div class="apple-list-row">
                                            <span class="t-meta">"Source A"</span>
                                            <span class="mono" style="font-size:12.5px;">{r.source_a}</span>
                                        </div>
                                        <div class="apple-list-row">
                                            <span class="t-meta">"Source B"</span>
                                            <span class="mono" style="font-size:12.5px;">{r.source_b}</span>
                                        </div>
                                        <div class="apple-list-row">
                                            <span class="t-meta">"Cause"</span>
                                            <span style="font-size:13px;text-align:right;max-width:72%;">{r.root_cause}</span>
                                        </div>
                                        <div class="apple-list-row">
                                            <span class="t-meta">"Fix"</span>
                                            <span style="font-size:13px;color:var(--green-text);font-weight:500;text-align:right;max-width:72%;">{r.mitigation}</span>
                                        </div>
                                    </div>

                                    <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap;">
                                        <button
                                            class="btn btn-secondary"
                                            on:click=move |_| {
                                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                                on_select_screen.run(ScreenId::Investigator);
                                            }
                                        >
                                            "Trace"
                                        </button>
                                        {if !is_done {
                                            if let Some(act) = linked_action {
                                                view! {
                                                    <button
                                                        class="btn btn-primary"
                                                        on:click=move |_| {
                                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                                            on_request_approve.run(act.clone());
                                                        }
                                                    >
                                                        {format!("Fix ({})", act.delta)}
                                                    </button>
                                                }.into_any()
                                            } else {
                                                ().into_any()
                                            }
                                        } else {
                                            ().into_any()
                                        }}
                                    </div>
                                </div>
                            }.into_any()
                        },
                        None => view! { <div class="t-sub">"No risks matched"</div> }.into_any(),
                    }}
                </div>
            </div>
        </div>
    }
}

#[component]
fn GraphScreen(
    risks: ReadSignal<Vec<RiskItem>>,
    nodes: ReadSignal<Vec<GraphNode>>,
    edges: ReadSignal<Vec<GraphEdge>>,
    actions: ReadSignal<Vec<RecommendedAction>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    set_selected_risk_id: WriteSignal<String>,
    on_select_screen: Callback<ScreenId>,
    on_request_approve: Callback<RecommendedAction>,
    sound_enabled: ReadSignal<bool>,
) -> impl IntoView {
    let init_nodes = nodes.get_untracked();
    let init_node_id = init_nodes
        .get(1)
        .or_else(|| init_nodes.first())
        .map(|n| n.id.clone())
        .unwrap_or_default();
    let (selected_node_id, set_selected_node_id) = signal(init_node_id);

    let active_node = Signal::derive(move || {
        let target = selected_node_id.get();
        let all = nodes.get();
        all.iter().find(|n| n.id == target).cloned().or_else(|| all.into_iter().next())
    });

    let blocked_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        nodes
            .get()
            .iter()
            .filter(|n| n.health == "Blocked" && n.action_id.as_ref().map(|id| !done.contains(id)).unwrap_or(false))
            .count()
    });

    view! {
        <div class="anim-enter grid-split">
            <div class="apple-card">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
                    <span class="t-headline">"Service topology"</span>
                    <Show
                        when={move || blocked_count.get() == 0}
                        fallback=move || view! { <span class="badge badge-red">{format!("{} blocked", blocked_count.get())}</span> }
                    >
                        <span class="badge badge-green">"Clear"</span>
                    </Show>
                </div>

                <svg viewBox="0 0 800 300" style="width:100%;height:auto;background:var(--bg-grouped);border-radius:var(--r-md);border:0.5px solid var(--separator);">
                    {move || {
                        let node_list = nodes.get();
                        edges.get().into_iter().filter_map(|edge| {
                            let from = node_list.iter().find(|n| n.id == edge.from)?;
                            let to = node_list.iter().find(|n| n.id == edge.to)?;
                            let crit_aid = edge.critical_action.clone();
                            let crit_aid_dash = crit_aid.clone();
                            let crit_aid_cls = crit_aid.clone();
                            let mx = (from.x + to.x) / 2;
                            let my = (from.y + to.y) / 2 - 8;
                            Some(view! {
                                <g>
                                    <line
                                        x1=from.x
                                        y1=from.y
                                        x2=to.x
                                        y2=to.y
                                        stroke={move || match &crit_aid {
                                            Some(aid) => if completed_action_ids.get().contains(aid) { "var(--green)" } else { "var(--red)" },
                                            None => "var(--separator-strong)",
                                        }}
                                        stroke-width={if edge.critical_action.is_some() { "1.8" } else { "1.2" }}
                                        stroke-dasharray={move || match &crit_aid_dash {
                                            Some(aid) => if completed_action_ids.get().contains(aid) { "none" } else { "6 4" },
                                            None => "none",
                                        }}
                                        class={move || match &crit_aid_cls {
                                            Some(aid) => if completed_action_ids.get().contains(aid) { "" } else { "edge-critical" },
                                            None => "",
                                        }}
                                    />
                                    <text
                                        x=mx
                                        y=my
                                        text-anchor="middle"
                                        style="font-size:10px;fill:var(--label-3);font-weight:500;"
                                    >
                                        {edge.relation}
                                    </text>
                                </g>
                            })
                        }).collect_view()
                    }}

                    {move || {
                        nodes.get().into_iter().map(|node| {
                            let nid = node.id.clone();
                            let nid_cmp = nid.clone();
                            let nid_cmp_w = nid.clone();
                            let aid_opt = node.action_id.clone();
                            let aid_opt_txt = aid_opt.clone();
                            let rx = node.x - 62;
                            let ry = node.y - 24;
                            let ty_top = node.y - 2;
                            let ty_bot = node.y + 14;
                            let default_health = node.health.clone();
                            let default_health_txt = node.health.clone();
                            let kind = node.kind.clone();
                            view! {
                                <g
                                    style="cursor:pointer;"
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Click, sound_enabled.get());
                                        set_selected_node_id.set(nid.clone());
                                    }
                                >
                                    <rect
                                        x=rx
                                        y=ry
                                        width="124"
                                        height="48"
                                        rx="10"
                                        fill="var(--bg-cell)"
                                        stroke={move || {
                                            if selected_node_id.get() == nid_cmp {
                                                "var(--accent)"
                                            } else if let Some(aid) = &aid_opt {
                                                if completed_action_ids.get().contains(aid) {
                                                    "var(--green)"
                                                } else if default_health == "Blocked" {
                                                    "var(--red)"
                                                } else {
                                                    "var(--orange)"
                                                }
                                            } else {
                                                "var(--green)"
                                            }
                                        }}
                                        stroke-width={move || if selected_node_id.get() == nid_cmp_w { "2" } else { "1.2" }}
                                    />
                                    <text x=node.x y=ty_top text-anchor="middle" style="font-size:12px;font-weight:500;fill:var(--label);">
                                        {node.label}
                                    </text>
                                    <text x=node.x y=ty_bot text-anchor="middle" style="font-size:10px;fill:var(--label-2);">
                                        {move || {
                                            let h = match &aid_opt_txt {
                                                Some(aid) if completed_action_ids.get().contains(aid) => "Healthy",
                                                _ => default_health_txt.as_str(),
                                            };
                                            format!("{} · {}", kind, h)
                                        }}
                                    </text>
                                </g>
                            }
                        }).collect_view()
                    }}
                </svg>
            </div>

            <div class="apple-card">
                {move || match active_node.get() {
                    Some(n) => {
                        let linked = n.risk_id.as_ref().and_then(|rid| risks.get().into_iter().find(|r| &r.id == rid));
                        let linked_action = n.action_id.as_ref().and_then(|aid| actions.get().into_iter().find(|a| &a.id == aid));
                        let is_fixed = n.action_id.as_ref().map(|aid| completed_action_ids.get().contains(aid)).unwrap_or(true);
                        view! {
                            <div>
                                <div style="display:flex;align-items:center;justify-content:space-between;">
                                    <h3 class="t-title-2">{n.label}</h3>
                                    {if is_fixed {
                                        view! { <span class="badge badge-green">"Healthy"</span> }.into_any()
                                    } else {
                                        view! { <span class="badge badge-red">{n.health}</span> }.into_any()
                                    }}
                                </div>
                                {match linked {
                                    Some(r) => {
                                        let rid = r.id.to_string();
                                        view! {
                                            <div class="apple-card" style="margin-top:16px;background:var(--bg-grouped);">
                                                <div class="t-meta mono">{r.ticket}</div>
                                                <div style="font-size:13.5px;font-weight:500;margin-top:4px;">{r.title}</div>
                                                <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
                                                    <button
                                                        class="btn btn-secondary"
                                                        on:click=move |_| {
                                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                                            set_selected_risk_id.set(rid.clone());
                                                            on_select_screen.run(ScreenId::Risks);
                                                        }
                                                    >
                                                        "Inspect"
                                                    </button>
                                                    {if !is_fixed {
                                                        if let Some(act) = linked_action {
                                                            view! {
                                                                <button
                                                                    class="btn btn-primary"
                                                                    on:click=move |_| {
                                                                        play_sound(SoundEffect::Click, sound_enabled.get());
                                                                        on_request_approve.run(act.clone());
                                                                    }
                                                                >
                                                                    {format!("Fix ({})", act.delta)}
                                                                </button>
                                                            }.into_any()
                                                        } else {
                                                            ().into_any()
                                                        }
                                                    } else {
                                                        ().into_any()
                                                    }}
                                                </div>
                                            </div>
                                        }.into_any()
                                    },
                                    None => view! {
                                        <p class="t-sub" style="margin-top:14px;">"No linked blockers"</p>
                                    }.into_any(),
                                }}
                            </div>
                        }.into_any()
                    },
                    None => view! { <div class="t-sub">"Select a node"</div> }.into_any(),
                }}
            </div>
        </div>
    }
}

#[component]
fn ReadinessScreen(
    risks: ReadSignal<Vec<RiskItem>>,
    actions: ReadSignal<Vec<RecommendedAction>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    what_if_ids: ReadSignal<Vec<String>>,
    set_what_if_ids: WriteSignal<Vec<String>>,
    cab_signed: ReadSignal<bool>,
    set_cab_signed: WriteSignal<bool>,
    projected_score: Signal<i32>,
    sound_enabled: ReadSignal<bool>,
    on_request_approve: Callback<RecommendedAction>,
) -> impl IntoView {
    let (cab_open, set_cab_open) = signal(false);

    view! {
        <div class="anim-enter" style="display:flex;flex-direction:column;gap:20px;">
            <div class="grid-split">
                <div class="apple-card">
                    <h2 class="t-title-2">"What-if sandbox"</h2>

                    <div class="apple-list" style="margin-top:14px;background:var(--bg-grouped);">
                        <For
                            each=move || risks.get()
                            key=|r| format!("{}|{}|{}|{}|{}|{}", r.id, r.ticket, r.title, r.service, r.score, r.impact_delta)
                            children=move |risk| {
                                let rid = risk.id.clone();
                                let rid_check = rid.clone();
                                let rid_stored = StoredValue::new(rid);
                                let aid = risk.action_id.clone();
                                let is_done = Signal::derive(move || completed_action_ids.get().contains(&aid));
                                let is_on = Signal::derive(move || is_done.get() || what_if_ids.get().contains(&rid_check));
                                view! {
                                    <div class="apple-list-row">
                                        <div>
                                            <div style="font-size:13.5px;font-weight:500;">
                                                {format!("{} · {}", risk.ticket, risk.service)}
                                            </div>
                                            <div class="t-meta">{risk.mitigation}</div>
                                        </div>
                                        <div style="display:flex;align-items:center;gap:12px;">
                                            <span class="t-meta mono tabular" style="color:var(--green-text);">
                                                {format!("+{}%", risk.impact_delta)}
                                            </span>
                                            <Show
                                                when=move || !is_done.get()
                                                fallback=|| view! { <span class="badge badge-green">"Done"</span> }
                                            >
                                                <button
                                                    class="apple-switch"
                                                    role="switch"
                                                    aria-checked={move || is_on.get().to_string()}
                                                    aria-label={format!("Simulate {}", risk.ticket)}
                                                    on:click=move |_| {
                                                        play_sound(SoundEffect::Toggle, sound_enabled.get());
                                                        let target_rid = rid_stored.get_value();
                                                        set_what_if_ids.update(|list| {
                                                            if let Some(pos) = list.iter().position(|x| x == &target_rid) {
                                                                list.remove(pos);
                                                            } else {
                                                                list.push(target_rid);
                                                            }
                                                        });
                                                    }
                                                ></button>
                                            </Show>
                                        </div>
                                    </div>
                                }
                            }
                        />
                    </div>
                </div>

                <div class="apple-card" style="text-align:center;display:flex;flex-direction:column;justify-content:space-between;align-items:center;">
                    <span class="t-headline">"Projected gate"</span>
                    <ReadinessGauge score=projected_score />
                    <button
                        class="btn btn-primary"
                        style="width:100%;"
                        on:click=move |_| {
                            play_sound(SoundEffect::Click, sound_enabled.get());
                            set_cab_open.set(true);
                        }
                    >
                        {move || if cab_signed.get() { "Signed · Manage" } else { "Sign CAB" }}
                    </button>
                </div>
            </div>

            <div class="apple-card">
                <div class="t-headline" style="margin-bottom:12px;">"Queue"</div>
                <div class="apple-list" style="border:0;box-shadow:none;">
                    <For
                        each=move || actions.get()
                        key=|a| format!("{}|{}|{}|{}|{}", a.id, a.target, a.title, a.points, a.channel)
                        children=move |act| {
                            let aid = act.id.clone();
                            let done = Signal::derive(move || completed_action_ids.get().contains(&aid));
                            let act_stored = StoredValue::new(act.clone());
                            view! {
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:13.5px;font-weight:500;">{act.title}</div>
                                        <div class="t-meta mono">{format!("{} · {}", act.target, act.delta)}</div>
                                    </div>
                                    <Show
                                        when=move || !done.get()
                                        fallback=|| view! { <span class="badge badge-green">"Done"</span> }
                                    >
                                        <button
                                            class="btn btn-secondary"
                                            on:click=move |_| {
                                                play_sound(SoundEffect::Click, sound_enabled.get());
                                                on_request_approve.run(act_stored.get_value());
                                            }
                                        >
                                            "Run"
                                        </button>
                                    </Show>
                                </div>
                            }
                        }
                    />
                </div>
            </div>

            <Show when=move || cab_open.get() fallback=|| ()>
                <div class="modal-backdrop" on:click=move |_| set_cab_open.set(false)>
                    <div class="modal-sheet anim-sheet" on:click=move |ev| ev.stop_propagation()>
                        <h3 class="t-title-2">"Release 2.8.0 sign-off"</h3>
                        <p class="t-sub" style="margin-top:8px;">{move || format!("Projected index {}%", projected_score.get())}</p>
                        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:20px;">
                            <button class="btn btn-secondary" on:click=move |_| set_cab_open.set(false)>"Close"</button>
                            <Show
                                when=move || cab_signed.get()
                                fallback=move || view! {
                                    <button
                                        class="btn btn-primary"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Success, sound_enabled.get());
                                            set_cab_signed.set(true);
                                            set_cab_open.set(false);
                                        }
                                    >
                                        "Confirm"
                                    </button>
                                }
                            >
                                <button
                                    class="btn btn-secondary"
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Click, sound_enabled.get());
                                        set_cab_signed.set(false);
                                        set_cab_open.set(false);
                                    }
                                >
                                    "Revoke sign-off"
                                </button>
                            </Show>
                        </div>
                    </div>
                </div>
            </Show>
        </div>
    }
}

#[component]
fn InvestigatorScreen(
    risks: ReadSignal<Vec<RiskItem>>,
    actions: ReadSignal<Vec<RecommendedAction>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    selected_risk_id: ReadSignal<String>,
    set_selected_risk_id: WriteSignal<String>,
    on_request_approve: Callback<RecommendedAction>,
    sound_enabled: ReadSignal<bool>,
) -> impl IntoView {
    let (trace_gen, set_trace_gen) = signal(0u32);

    let active_risk = Signal::derive(move || {
        let all = risks.get();
        let target = selected_risk_id.get();
        all.iter().find(|r| r.id == target).cloned().or_else(|| all.into_iter().next())
    });

    view! {
        <div class="anim-enter" style="display:flex;flex-direction:column;gap:16px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                <div class="apple-segmented">
                    <For
                        each=move || risks.get()
                        key=|r| format!("{}|{}|{}|{}|{}|{}", r.id, r.ticket, r.title, r.service, r.score, r.impact_delta)
                        children=move |risk| {
                            let rid = risk.id.clone();
                            let rid_cmp = rid.clone();
                            view! {
                                <button
                                    aria-pressed={move || (selected_risk_id.get() == rid_cmp).to_string()}
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Click, sound_enabled.get());
                                        set_selected_risk_id.set(rid.clone());
                                    }
                                >
                                    {risk.ticket}
                                </button>
                            }
                        }
                    />
                </div>

                <button
                    class="btn btn-secondary"
                    on:click=move |_| {
                        play_sound(SoundEffect::Success, sound_enabled.get());
                        set_trace_gen.update(|g| *g += 1);
                    }
                >
                    "Re-run trace"
                </button>
            </div>

            {move || {
                let _gen = trace_gen.get();
                match active_risk.get() {
                    Some(r) => {
                        let is_done = completed_action_ids.get().contains(&r.action_id.to_string());
                        let linked_act = actions.get().into_iter().find(|a| a.id == r.action_id);
                        let steps = [
                            ("01 Ingest", r.source_a.to_string()),
                            ("02 Join", r.source_b.to_string()),
                            ("03 Cause", r.root_cause.to_string()),
                            ("04 Fix", r.mitigation.to_string()),
                        ];
                        view! {
                            <div class="apple-card">
                                <div style="display:flex;align-items:center;justify-content:space-between;">
                                    <span class="t-meta mono">{r.ticket}</span>
                                    {if is_done {
                                        view! { <span class="badge badge-green">"Resolved"</span> }.into_any()
                                    } else {
                                        view! { <SeverityBadge severity=r.severity /> }.into_any()
                                    }}
                                </div>
                                <h2 class="t-title-2" style="margin-top:4px;">{r.title}</h2>

                                <div class="apple-list" style="margin-top:16px;background:var(--bg-grouped);">
                                    {steps.into_iter().enumerate().map(|(idx, (label, body))| {
                                        let delay = format!("anim-enter anim-delay-{}", idx + 1);
                                        let is_last = idx == 3;
                                        let act_opt = if is_last { linked_act.clone() } else { None };
                                        view! {
                                            <div class=format!("apple-list-row {}", delay)>
                                                <span class="t-meta mono" style="width:88px;flex-shrink:0;">{label}</span>
                                                <span style="font-size:13.5px;flex:1;">{body}</span>
                                                {if is_last && !is_done {
                                                    if let Some(act) = act_opt {
                                                        view! {
                                                            <button
                                                                class="btn btn-primary"
                                                                style="height:30px;padding:0 12px;font-size:12px;"
                                                                on:click=move |_| {
                                                                    play_sound(SoundEffect::Click, sound_enabled.get());
                                                                    on_request_approve.run(act.clone());
                                                                }
                                                            >
                                                                "Apply"
                                                            </button>
                                                        }.into_any()
                                                    } else {
                                                        ().into_any()
                                                    }
                                                } else if is_last && is_done {
                                                    view! { <span class="badge badge-green">"Done"</span> }.into_any()
                                                } else {
                                                    ().into_any()
                                                }}
                                            </div>
                                        }
                                    }).collect_view()}
                                </div>
                            </div>
                        }.into_any()
                    },
                    None => view! { <div class="t-sub">"No selection"</div> }.into_any(),
                }
            }}
        </div>
    }
}

#[component]
fn DecisionsScreen(
    decisions: ReadSignal<Vec<ArchDecision>>,
    actions: ReadSignal<Vec<RecommendedAction>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    on_request_approve: Callback<RecommendedAction>,
    sound_enabled: ReadSignal<bool>,
) -> impl IntoView {
    let (selected_adr, set_selected_adr) = signal::<Option<ArchDecision>>(None);

    view! {
        <div class="anim-enter" style="display:flex;flex-direction:column;gap:16px;">
            <div class="apple-list">
                <For
                    each=move || decisions.get()
                    key=|d| format!("{}|{}|{}|{}", d.id, d.title, d.status, d.runtime_text)
                    children=move |adr| {
                        let adr_click = adr.clone();
                        let aid = adr.action_id.clone();
                        let aid_sub = aid.clone();
                        let base_status = adr.status.clone();
                        let owner = adr.owner.clone();
                        let decision_text = adr.decision_text.clone();
                        let runtime_text = adr.runtime_text.clone();
                        let base_badge = if adr.status == "Conflict" { "badge badge-red" } else { "badge badge-orange" };
                        view! {
                            <div class="apple-list-row">
                                <div>
                                    <div style="display:flex;align-items:center;gap:8px;">
                                        <span class="t-meta mono" style="color:var(--accent-text);">{adr.id}</span>
                                        <span style="font-size:14px;font-weight:500;">{adr.title}</span>
                                    </div>
                                    <div class="t-meta mono" style="margin-top:4px;">
                                        {move || {
                                            if completed_action_ids.get().contains(&aid_sub) {
                                                format!("{} · {} (enforced)", owner, decision_text)
                                            } else {
                                                format!("{} · {} -> {}", owner, decision_text, runtime_text)
                                            }
                                        }}
                                    </div>
                                </div>
                                <div style="display:flex;align-items:center;gap:10px;">
                                    {move || {
                                        if completed_action_ids.get().contains(&aid) {
                                            view! { <span class="badge badge-green">"Compliant"</span> }.into_any()
                                        } else {
                                            view! { <span class=base_badge>{base_status.clone()}</span> }.into_any()
                                        }
                                    }}
                                    <button
                                        class="btn btn-secondary"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                            set_selected_adr.set(Some(adr_click.clone()));
                                        }
                                    >
                                        "Diff"
                                    </button>
                                </div>
                            </div>
                        }
                    }
                />
            </div>

            <Show when=move || selected_adr.get().is_some() fallback=|| ()>
                {move || {
                    let Some(adr) = selected_adr.get() else {
                        return ().into_any();
                    };
                    let is_done = completed_action_ids.get().contains(&adr.action_id.to_string());
                    let linked_act = actions.get().into_iter().find(|a| a.id == adr.action_id);
                    view! {
                        <div class="modal-backdrop" on:click=move |_| set_selected_adr.set(None)>
                            <div class="modal-sheet anim-sheet" on:click=move |ev| ev.stop_propagation()>
                                <div class="t-meta mono">{format!("{} · {}", adr.id, adr.owner)}</div>
                                <h3 class="t-title-2" style="margin-top:4px;">{adr.title}</h3>
                                <div class="grid-2" style="margin-top:16px;">
                                    <div class="apple-card" style="background:var(--green-tint);">
                                        <div class="t-meta" style="color:var(--green-text);">"Policy"</div>
                                        <div class="mono" style="font-size:13px;margin-top:6px;">{adr.decision_text.clone()}</div>
                                    </div>
                                    <div class="apple-card" style=if is_done { "background:var(--green-tint);" } else { "background:var(--red-tint);" }>
                                        <div class="t-meta" style=if is_done { "color:var(--green-text);" } else { "color:var(--red-text);" }>"Observed"</div>
                                        <div class="mono" style="font-size:13px;margin-top:6px;">
                                            {if is_done { adr.decision_text } else { adr.runtime_text }}
                                        </div>
                                    </div>
                                </div>
                                <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:20px;">
                                    <button class="btn btn-secondary" on:click=move |_| set_selected_adr.set(None)>"Done"</button>
                                    {if !is_done {
                                        if let Some(act) = linked_act {
                                            view! {
                                                <button
                                                    class="btn btn-primary"
                                                    on:click=move |_| {
                                                        play_sound(SoundEffect::Click, sound_enabled.get());
                                                        set_selected_adr.set(None);
                                                        on_request_approve.run(act.clone());
                                                    }
                                                >
                                                    "Apply patch"
                                                </button>
                                            }.into_any()
                                        } else {
                                            ().into_any()
                                        }
                                    } else {
                                        ().into_any()
                                    }}
                                </div>
                            </div>
                        </div>
                    }.into_any()
                }}
            </Show>
        </div>
    }
}

#[component]
fn ActionsScreen(
    actions: ReadSignal<Vec<RecommendedAction>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    what_if_ids: ReadSignal<Vec<String>>,
    audit_logs: ReadSignal<Vec<AuditEntry>>,
    sound_enabled: ReadSignal<bool>,
    on_request_approve: Callback<RecommendedAction>,
    on_run_all: Callback<()>,
    on_reset: Callback<()>,
) -> impl IntoView {
    let (copy_state, set_copy_state) = signal("idle");
    let copy_timer = StoredValue::new(None::<i32>);

    on_cleanup(move || {
        if let Some(win) = web_sys::window() {
            if let Some(id) = copy_timer.get_value() {
                win.clear_timeout_with_handle(id);
            }
        }
    });

    let remaining = Signal::derive(move || {
        let done = completed_action_ids.get();
        actions.get().iter().filter(|a| !done.contains(&a.id.to_string())).count()
    });

    let has_changes = Signal::derive(move || {
        !completed_action_ids.get().is_empty() || !what_if_ids.get().is_empty()
    });

    view! {
        <div class="anim-enter grid-split">
            <div class="apple-card">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:8px;">
                    <h2 class="t-headline">"Pending"</h2>
                    <div style="display:flex;gap:6px;">
                        <Show when={move || has_changes.get()} fallback=|| ()>
                            <button
                                class="btn btn-secondary"
                                style="height:30px;padding:0 10px;font-size:12px;"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Click, sound_enabled.get());
                                    on_reset.run(());
                                }
                            >
                                <LineIcon kind=IconKind::RotateCcw />
                                <span>"Reset"</span>
                            </button>
                        </Show>
                        <Show when={move || remaining.get() > 0} fallback=|| ()>
                            <button
                                class="btn btn-primary"
                                style="height:30px;padding:0 12px;font-size:12px;"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Success, sound_enabled.get());
                                    on_run_all.run(());
                                }
                            >
                                "Run all"
                            </button>
                        </Show>
                    </div>
                </div>

                <div class="apple-list" style="border:0;box-shadow:none;">
                    <For
                        each=move || actions.get()
                        key=|a| format!("{}|{}|{}|{}|{}", a.id, a.target, a.title, a.points, a.channel)
                        children=move |act| {
                            let aid = act.id.clone();
                            let done = Signal::derive(move || completed_action_ids.get().contains(&aid));
                            let act_stored = StoredValue::new(act.clone());
                            view! {
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:13.5px;font-weight:500;">{act.title}</div>
                                        <div class="t-meta mono" style="margin-top:2px;">
                                            {format!("{} · {} · {}", act.target, act.channel, act.delta)}
                                        </div>
                                    </div>
                                    <Show
                                        when=move || !done.get()
                                        fallback=|| view! { <span class="badge badge-green">"Done"</span> }
                                    >
                                        <button
                                            class="btn btn-secondary"
                                            on:click=move |_| {
                                                play_sound(SoundEffect::Click, sound_enabled.get());
                                                on_request_approve.run(act_stored.get_value());
                                            }
                                        >
                                            "Execute"
                                        </button>
                                    </Show>
                                </div>
                            }
                        }
                    />
                </div>
            </div>

            <div class="apple-card">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
                    <h2 class="t-headline">"Log"</h2>
                    <button
                        class="btn btn-ghost"
                        style="height:28px;padding:0 8px;font-size:12px;"
                        on:click=move |_| {
                            play_sound(SoundEffect::Click, sound_enabled.get());
                            let summary = audit_logs
                                .get()
                                .iter()
                                .map(|l| format!("{} | {} | {} | {}", l.timestamp, l.target, l.action, l.outcome))
                                .collect::<Vec<_>>()
                                .join("\n");
                            if let Some(win) = web_sys::window() {
                                if let Some(prev) = copy_timer.get_value() {
                                    win.clear_timeout_with_handle(prev);
                                }
                                let promise = win.navigator().clipboard().write_text(&summary);
                                let on_ok = wasm_bindgen::closure::Closure::once(move |_: wasm_bindgen::JsValue| {
                                    let _ = set_copy_state.try_set("copied");
                                });
                                let on_err = wasm_bindgen::closure::Closure::once(move |_: wasm_bindgen::JsValue| {
                                    let _ = set_copy_state.try_set("error");
                                });
                                let _ = promise.then2(&on_ok, &on_err);
                                on_ok.forget();
                                on_err.forget();

                                let cb = wasm_bindgen::closure::Closure::once(move || {
                                    let _ = set_copy_state.try_set("idle");
                                });
                                if let Ok(id) = win.set_timeout_with_callback_and_timeout_and_arguments_0(
                                    cb.as_ref().unchecked_ref(),
                                    1800,
                                ) {
                                    copy_timer.set_value(Some(id));
                                }
                                cb.forget();
                            }
                        }
                    >
                        {move || match copy_state.get() {
                            "copied" => view! {
                                <LineIcon kind=IconKind::Check />
                                <span>"Copied"</span>
                            }.into_any(),
                            "error" => view! {
                                <span>"Denied"</span>
                            }.into_any(),
                            _ => view! {
                                <LineIcon kind=IconKind::Copy />
                                <span>"Copy"</span>
                            }.into_any(),
                        }}
                    </button>
                </div>
                <div class="apple-list" style="border:0;box-shadow:none;">
                    <For
                        each=move || audit_logs.get()
                        key=|l| format!("{}|{}|{}|{}|{}", l.id, l.timestamp, l.target, l.outcome, l.action)
                        children=move |log| {
                            view! {
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:13.5px;font-weight:500;">{log.action}</div>
                                        <div class="t-meta mono">{format!("{} · {}", log.timestamp, log.target)}</div>
                                    </div>
                                    <span class="badge badge-neutral">{log.outcome}</span>
                                </div>
                            }
                        }
                    />
                </div>
            </div>
        </div>
    }
}

#[component]
fn SettingsScreen(
    sound_enabled: ReadSignal<bool>,
    set_sound_enabled: WriteSignal<bool>,
    sandbox_mode: ReadSignal<bool>,
    set_sandbox_mode: WriteSignal<bool>,
    mcp_status: ReadSignal<McpStatus>,
    on_open_mcp: Callback<()>,
    on_reset: Callback<()>,
) -> impl IntoView {
    view! {
        <div class="anim-enter" style="max-width:640px;display:flex;flex-direction:column;gap:20px;">
            <div>
                <div class="apple-section-header">"MCP data source"</div>
                <div class="apple-list">
                    <div class="apple-list-row">
                        <div>
                            <div style="font-size:14px;font-weight:500;">"Connected server"</div>
                            <div class="t-meta mono" style="margin-top:2px;">
                                {move || match mcp_status.get() {
                                    McpStatus::Connected { mode, site_url, latency_ms, .. } => {
                                        format!("{} · {} ({} ms)", if mode == "LIVE_ATLASSIAN_CLOUD" { "Live" } else { "Sandbox" }, site_url, latency_ms)
                                    }
                                    McpStatus::Connecting => "Connecting...".to_string(),
                                    McpStatus::Error(e) => e,
                                    McpStatus::Disconnected => "Using built-in demo dataset".to_string(),
                                }}
                            </div>
                        </div>
                        <button
                            class="btn btn-primary"
                            style="height:30px;padding:0 12px;font-size:12.5px;"
                            on:click=move |_| {
                                play_sound(SoundEffect::Click, sound_enabled.get());
                                on_open_mcp.run(());
                            }
                        >
                            {move || if matches!(mcp_status.get(), McpStatus::Connected { .. }) { "Manage" } else { "Connect MCP" }}
                        </button>
                    </div>
                </div>
            </div>

            <div>
                <div class="apple-section-header">"Controls"</div>
                <div class="apple-list">
                    <div class="apple-list-row">
                        <span style="font-size:14px;font-weight:500;">"Tactile audio"</span>
                        <button
                            class="apple-switch"
                            role="switch"
                            aria-checked={move || sound_enabled.get().to_string()}
                            aria-label="Tactile audio"
                            on:click=move |_| {
                                let next = !sound_enabled.get();
                                set_sound_enabled.set(next);
                                play_sound(SoundEffect::Toggle, next);
                            }
                        ></button>
                    </div>
                    <div class="apple-list-row">
                        <span style="font-size:14px;font-weight:500;">"Sandbox mode"</span>
                        <button
                            class="apple-switch"
                            role="switch"
                            aria-checked={move || sandbox_mode.get().to_string()}
                            aria-label="Sandbox mode"
                            on:click=move |_| {
                                play_sound(SoundEffect::Toggle, sound_enabled.get());
                                set_sandbox_mode.update(|v| *v = !*v);
                            }
                        ></button>
                    </div>
                    <div class="apple-list-row">
                        <span style="font-size:14px;font-weight:500;">"Simulation state"</span>
                        <button
                            class="btn btn-secondary"
                            style="height:30px;padding:0 12px;font-size:12.5px;"
                            on:click=move |_| {
                                play_sound(SoundEffect::Click, sound_enabled.get());
                                on_reset.run(());
                            }
                        >
                            "Reset"
                        </button>
                    </div>
                </div>
            </div>

            <div>
                <div class="apple-section-header">"Runtime"</div>
                <div class="apple-list">
                    <div class="apple-list-row">
                        <span style="font-size:14px;font-weight:500;">"Core"</span>
                        <span class="t-meta mono">"Rust · wasm32"</span>
                    </div>
                    <div class="apple-list-row">
                        <span style="font-size:14px;font-weight:500;">"Appearance"</span>
                        <span class="t-meta">"System"</span>
                    </div>
                </div>
            </div>
        </div>
    }
}
