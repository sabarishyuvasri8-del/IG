use leptos::prelude::*;

use crate::audio::{play_sound, SoundEffect};
use crate::components::{ReadinessGauge, SeverityBadge};
use crate::data::{
    graph_edges, graph_nodes, initial_decisions, service_health_rows, ArchDecision, AuditEntry,
    RecommendedAction, RiskItem, ScreenId, Severity,
};
use crate::icons::{IconKind, LineIcon};

#[component]
pub fn CockpitView(
    screen: ReadSignal<ScreenId>,
    on_select_screen: Callback<ScreenId>,
    risks: ReadSignal<Vec<RiskItem>>,
    selected_risk_id: ReadSignal<String>,
    set_selected_risk_id: WriteSignal<String>,
    actions: ReadSignal<Vec<RecommendedAction>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    audit_logs: ReadSignal<Vec<AuditEntry>>,
    readiness_score: Signal<i32>,
    sound_enabled: ReadSignal<bool>,
    set_sound_enabled: WriteSignal<bool>,
    sandbox_mode: ReadSignal<bool>,
    set_sandbox_mode: WriteSignal<bool>,
    on_request_approve: Callback<RecommendedAction>,
) -> impl IntoView {
    view! {
        {move || match screen.get() {
            ScreenId::Overview => view! {
                <OverviewScreen
                    risks=risks
                    readiness_score=readiness_score
                    audit_logs=audit_logs
                    on_select_screen=on_select_screen
                    set_selected_risk_id=set_selected_risk_id
                    sound_enabled=sound_enabled
                />
            }.into_any(),
            ScreenId::Risks => view! {
                <RisksScreen
                    risks=risks
                    selected_risk_id=selected_risk_id
                    set_selected_risk_id=set_selected_risk_id
                    sound_enabled=sound_enabled
                    on_select_screen=on_select_screen
                />
            }.into_any(),
            ScreenId::Graph => view! {
                <GraphScreen
                    risks=risks
                    set_selected_risk_id=set_selected_risk_id
                    on_select_screen=on_select_screen
                    sound_enabled=sound_enabled
                />
            }.into_any(),
            ScreenId::Readiness => view! {
                <ReadinessScreen
                    risks=risks
                    actions=actions
                    completed_action_ids=completed_action_ids
                    readiness_score=readiness_score
                    sound_enabled=sound_enabled
                    on_request_approve=on_request_approve
                />
            }.into_any(),
            ScreenId::Investigator => view! {
                <InvestigatorScreen
                    risks=risks
                    selected_risk_id=selected_risk_id
                    set_selected_risk_id=set_selected_risk_id
                    sound_enabled=sound_enabled
                />
            }.into_any(),
            ScreenId::Decisions => view! {
                <DecisionsScreen sound_enabled=sound_enabled />
            }.into_any(),
            ScreenId::Actions => view! {
                <ActionsScreen
                    actions=actions
                    completed_action_ids=completed_action_ids
                    audit_logs=audit_logs
                    sound_enabled=sound_enabled
                    on_request_approve=on_request_approve
                />
            }.into_any(),
            ScreenId::Settings => view! {
                <SettingsScreen
                    sound_enabled=sound_enabled
                    set_sound_enabled=set_sound_enabled
                    sandbox_mode=sandbox_mode
                    set_sandbox_mode=set_sandbox_mode
                />
            }.into_any(),
        }}
    }
}

#[component]
fn OverviewScreen(
    risks: ReadSignal<Vec<RiskItem>>,
    readiness_score: Signal<i32>,
    audit_logs: ReadSignal<Vec<AuditEntry>>,
    on_select_screen: Callback<ScreenId>,
    set_selected_risk_id: WriteSignal<String>,
    sound_enabled: ReadSignal<bool>,
) -> impl IntoView {
    let services = service_health_rows();
    let crit_count = Signal::derive(move || {
        risks.get().iter().filter(|r| r.severity == Severity::Critical).count()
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
                    <div class="t-stat" style="margin-top:8px;color:var(--red-text);">{move || crit_count.get()}</div>
                    <div class="t-meta" style="margin-top:6px;">"Tier-0 holds"</div>
                </div>
                <div class="apple-card">
                    <div class="t-meta">"ADR drift"</div>
                    <div class="t-stat" style="margin-top:8px;color:var(--orange-text);">"2"</div>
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
                            key=|r| r.id
                            children=move |risk| {
                                let rid = risk.id.to_string();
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
                                                <span style="font-size:13.5px;font-weight:500;">{risk.title}</span>
                                            </div>
                                            <div class="t-meta" style="margin-top:2px;">{risk.service}</div>
                                        </div>
                                        <div style="display:flex;align-items:center;gap:8px;">
                                            <SeverityBadge severity=risk.severity />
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
                        {services.into_iter().map(|svc| {
                            let badge = if svc.readiness >= 90 { "badge badge-green" } else if svc.readiness >= 80 { "badge badge-orange" } else { "badge badge-red" };
                            view! {
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:13.5px;font-weight:500;">{svc.name}</div>
                                        <div class="t-meta mono">{format!("{} ms · {}", svc.latency_ms, svc.error_rate)}</div>
                                    </div>
                                    <span class=badge>{format!("{}% · {}", svc.readiness, svc.status)}</span>
                                </div>
                            }
                        }).collect_view()}
                    </div>
                </div>

                <div class="apple-card">
                    <div class="t-headline" style="margin-bottom:12px;">"Audit log"</div>
                    <div class="apple-list" style="border:0;box-shadow:none;">
                        <For
                            each=move || audit_logs.get()
                            key=|log| log.id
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
        </div>
    }
}

#[component]
fn RisksScreen(
    risks: ReadSignal<Vec<RiskItem>>,
    selected_risk_id: ReadSignal<String>,
    set_selected_risk_id: WriteSignal<String>,
    sound_enabled: ReadSignal<bool>,
    on_select_screen: Callback<ScreenId>,
) -> impl IntoView {
    let (filter, set_filter) = signal("All".to_string());
    let (query, set_query) = signal(String::new());

    let filtered_risks = Signal::derive(move || {
        let f = filter.get();
        let q = query.get().to_lowercase();
        risks
            .get()
            .into_iter()
            .filter(|r| {
                let matches_sev = match f.as_str() {
                    "Critical" => r.severity == Severity::Critical,
                    "High" => r.severity == Severity::High,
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
                    {["All", "Critical", "High"].into_iter().map(|key| {
                        let k = key.to_string();
                        let k_click = k.clone();
                        view! {
                            <button
                                attr:aria-pressed=move || (filter.get() == k).to_string()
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
                    <For
                        each=move || filtered_risks.get()
                        key=|r| r.id
                        children=move |risk| {
                            let rid = risk.id.to_string();
                            let rid_cmp = rid.clone();
                            view! {
                                <button
                                    class="apple-list-row"
                                    attr:aria-selected=move || (selected_risk_id.get() == rid_cmp).to_string()
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Click, sound_enabled.get());
                                        set_selected_risk_id.set(rid.clone());
                                    }
                                >
                                    <div>
                                        <div style="display:flex;align-items:center;gap:8px;">
                                            <span class="t-meta mono" style="color:var(--accent-text);">{risk.ticket}</span>
                                            <SeverityBadge severity=risk.severity />
                                        </div>
                                        <div style="font-size:13.5px;font-weight:500;margin-top:4px;">{risk.title}</div>
                                        <div class="t-meta" style="margin-top:2px;">{format!("{} · Score {}", risk.service, risk.score)}</div>
                                    </div>
                                </button>
                            }
                        }
                    />
                </div>

                <div class="apple-card">
                    {move || match active_risk.get() {
                        Some(r) => view! {
                            <div>
                                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                                    <span class="t-meta mono" style="color:var(--accent-text);">
                                        {format!("{} · {}", r.ticket, r.owner)}
                                    </span>
                                    <SeverityBadge severity=r.severity />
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

                                <div style="margin-top:16px;display:flex;gap:8px;">
                                    <button
                                        class="btn btn-primary"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            on_select_screen.run(ScreenId::Investigator);
                                        }
                                    >
                                        "Trace"
                                    </button>
                                    <button
                                        class="btn btn-secondary"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            on_select_screen.run(ScreenId::Actions);
                                        }
                                    >
                                        "Stage fix"
                                    </button>
                                </div>
                            </div>
                        }.into_any(),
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
    set_selected_risk_id: WriteSignal<String>,
    on_select_screen: Callback<ScreenId>,
    sound_enabled: ReadSignal<bool>,
) -> impl IntoView {
    let nodes = graph_nodes();
    let edges = graph_edges();
    let (selected_node_id, set_selected_node_id) = signal("auth".to_string());

    let node_lookup = nodes.clone();
    let active_node = Signal::derive(move || {
        let target = selected_node_id.get();
        node_lookup.iter().find(|n| n.id == target).cloned()
    });

    view! {
        <div class="anim-enter grid-split">
            <div class="apple-card">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
                    <span class="t-headline">"Service topology"</span>
                    <span class="badge badge-red">"2 blocked"</span>
                </div>

                <svg viewBox="0 0 800 300" style="width:100%;height:auto;background:var(--bg-grouped);border-radius:var(--r-md);border:0.5px solid var(--separator);">
                    {edges.into_iter().map(|edge| {
                        let from = nodes.iter().find(|n| n.id == edge.from).unwrap();
                        let to = nodes.iter().find(|n| n.id == edge.to).unwrap();
                        let stroke = if edge.critical { "var(--red)" } else { "var(--separator-strong)" };
                        let mx = (from.x + to.x) / 2;
                        let my = (from.y + to.y) / 2 - 8;
                        view! {
                            <g>
                                <line
                                    x1=from.x
                                    y1=from.y
                                    x2=to.x
                                    y2=to.y
                                    stroke=stroke
                                    stroke-width=if edge.critical { "1.8" } else { "1.2" }
                                    stroke-dasharray=if edge.critical { "6 4" } else { "none" }
                                    class=if edge.critical { "edge-critical" } else { "" }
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
                        }
                    }).collect_view()}

                    {nodes.clone().into_iter().map(|node| {
                        let nid = node.id.to_string();
                        let nid_cmp = nid.clone();
                        let nid_cmp_w = nid.clone();
                        let rx = node.x - 62;
                        let ry = node.y - 24;
                        let ty_top = node.y - 2;
                        let ty_bot = node.y + 14;
                        let stroke = match node.health {
                            "Blocked" => "var(--red)",
                            "Degraded" | "Warn" | "Hold" => "var(--orange)",
                            _ => "var(--green)",
                        };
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
                                    stroke={move || if selected_node_id.get() == nid_cmp { "var(--accent)" } else { stroke }}
                                    stroke-width={move || if selected_node_id.get() == nid_cmp_w { "2" } else { "1.2" }}
                                />
                                <text x=node.x y=ty_top text-anchor="middle" style="font-size:12px;font-weight:500;fill:var(--label);">
                                    {node.label}
                                </text>
                                <text x=node.x y=ty_bot text-anchor="middle" style="font-size:10px;fill:var(--label-2);">
                                    {format!("{} · {}", node.kind, node.health)}
                                </text>
                            </g>
                        }
                    }).collect_view()}
                </svg>
            </div>

            <div class="apple-card">
                {move || match active_node.get() {
                    Some(n) => {
                        let linked = n.risk_id.and_then(|rid| risks.get().into_iter().find(|r| r.id == rid));
                        view! {
                            <div>
                                <div style="display:flex;align-items:center;justify-content:space-between;">
                                    <h3 class="t-title-2">{n.label}</h3>
                                    <span class="badge badge-neutral">{n.health}</span>
                                </div>
                                {match linked {
                                    Some(r) => {
                                        let rid = r.id.to_string();
                                        view! {
                                            <div class="apple-card" style="margin-top:16px;background:var(--bg-grouped);">
                                                <div class="t-meta mono">{r.ticket}</div>
                                                <div style="font-size:13.5px;font-weight:500;margin-top:4px;">{r.title}</div>
                                                <button
                                                    class="btn btn-primary"
                                                    style="margin-top:14px;"
                                                    on:click=move |_| {
                                                        play_sound(SoundEffect::Tab, sound_enabled.get());
                                                        set_selected_risk_id.set(rid.clone());
                                                        on_select_screen.run(ScreenId::Risks);
                                                    }
                                                >
                                                    "Inspect"
                                                </button>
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
    readiness_score: Signal<i32>,
    sound_enabled: ReadSignal<bool>,
    on_request_approve: Callback<RecommendedAction>,
) -> impl IntoView {
    let (what_if_ids, set_what_if_ids) = signal(Vec::<String>::new());
    let (cab_open, set_cab_open) = signal(false);
    let (cab_signed, set_cab_signed) = signal(false);

    let simulated_score = Signal::derive(move || {
        let base = readiness_score.get();
        let ids = what_if_ids.get();
        let extra: i32 = risks
            .get()
            .iter()
            .filter(|r| ids.contains(&r.id.to_string()))
            .map(|r| r.impact_delta)
            .sum();
        (base + extra).clamp(0, 100)
    });

    view! {
        <div class="anim-enter" style="display:flex;flex-direction:column;gap:20px;">
            <div class="grid-split">
                <div class="apple-card">
                    <h2 class="t-title-2">"What-if sandbox"</h2>

                    <div class="apple-list" style="margin-top:14px;background:var(--bg-grouped);">
                        <For
                            each=move || risks.get()
                            key=|r| r.id
                            children=move |risk| {
                                let rid = risk.id.to_string();
                                let rid_check = rid.clone();
                                let is_on = move || what_if_ids.get().contains(&rid_check);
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
                                            <button
                                                class="apple-switch"
                                                role="switch"
                                                attr:aria-checked=move || is_on().to_string()
                                                on:click=move |_| {
                                                    play_sound(SoundEffect::Toggle, sound_enabled.get());
                                                    set_what_if_ids.update(|list| {
                                                        if let Some(pos) = list.iter().position(|x| x == &rid) {
                                                            list.remove(pos);
                                                        } else {
                                                            list.push(rid.clone());
                                                        }
                                                    });
                                                }
                                            ></button>
                                        </div>
                                    </div>
                                }
                            }
                        />
                    </div>
                </div>

                <div class="apple-card" style="text-align:center;display:flex;flex-direction:column;justify-content:space-between;align-items:center;">
                    <span class="t-headline">"Projected gate"</span>
                    <ReadinessGauge score=simulated_score />
                    <button
                        class="btn btn-primary"
                        style="width:100%;"
                        on:click=move |_| {
                            play_sound(SoundEffect::Click, sound_enabled.get());
                            set_cab_open.set(true);
                        }
                    >
                        {move || if cab_signed.get() { "Signed" } else { "Sign CAB" }}
                    </button>
                </div>
            </div>

            <div class="apple-card">
                <div class="t-headline" style="margin-bottom:12px;">"Queue"</div>
                <div class="apple-list" style="border:0;box-shadow:none;">
                    <For
                        each=move || actions.get()
                        key=|a| a.id
                        children=move |act| {
                            let aid = act.id.to_string();
                            let done = move || completed_action_ids.get().contains(&aid);
                            let act_stored = StoredValue::new(act.clone());
                            view! {
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:13.5px;font-weight:500;">{act.title}</div>
                                        <div class="t-meta mono">{format!("{} · {}", act.target, act.delta)}</div>
                                    </div>
                                    <Show
                                        when=move || !done()
                                        fallback=|| view! { <span class="badge badge-green">"Done"</span> }
                                    >
                                        <button
                                            class="btn btn-secondary"
                                            on:click=move |_| on_request_approve.run(act_stored.get_value())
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
                        <p class="t-sub" style="margin-top:8px;">{move || format!("Projected index {}%", simulated_score.get())}</p>
                        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:20px;">
                            <button class="btn btn-secondary" on:click=move |_| set_cab_open.set(false)>"Close"</button>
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
    selected_risk_id: ReadSignal<String>,
    set_selected_risk_id: WriteSignal<String>,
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
                        key=|r| r.id
                        children=move |risk| {
                            let rid = risk.id.to_string();
                            let rid_cmp = rid.clone();
                            view! {
                                <button
                                    attr:aria-pressed=move || (selected_risk_id.get() == rid_cmp).to_string()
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
                        let steps = [
                            ("01 Ingest", r.source_a.to_string()),
                            ("02 Join", r.source_b.to_string()),
                            ("03 Cause", r.root_cause.to_string()),
                            ("04 Fix", r.mitigation.to_string()),
                        ];
                        view! {
                            <div class="apple-card">
                                <div class="t-meta mono">{r.ticket}</div>
                                <h2 class="t-title-2" style="margin-top:4px;">{r.title}</h2>

                                <div class="apple-list" style="margin-top:16px;background:var(--bg-grouped);">
                                    {steps.into_iter().enumerate().map(|(idx, (label, body))| {
                                        let delay = format!("anim-enter anim-delay-{}", idx + 1);
                                        view! {
                                            <div class=format!("apple-list-row {}", delay)>
                                                <span class="t-meta mono" style="width:96px;flex-shrink:0;">{label}</span>
                                                <span style="font-size:13.5px;flex:1;">{body}</span>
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
fn DecisionsScreen(sound_enabled: ReadSignal<bool>) -> impl IntoView {
    let decisions = initial_decisions();
    let (selected_adr, set_selected_adr) = signal::<Option<ArchDecision>>(None);

    view! {
        <div class="anim-enter" style="display:flex;flex-direction:column;gap:16px;">
            <div class="apple-list">
                {decisions.into_iter().map(|adr| {
                    let adr_click = adr.clone();
                    let badge = if adr.status == "Conflict" { "badge badge-red" } else { "badge badge-orange" };
                    view! {
                        <div class="apple-list-row">
                            <div>
                                <div style="display:flex;align-items:center;gap:8px;">
                                    <span class="t-meta mono" style="color:var(--accent-text);">{adr.id}</span>
                                    <span style="font-size:14px;font-weight:500;">{adr.title}</span>
                                </div>
                                <div class="t-meta mono" style="margin-top:4px;">
                                    {format!("{} · {} -> {}", adr.owner, adr.decision_text, adr.runtime_text)}
                                </div>
                            </div>
                            <div style="display:flex;align-items:center;gap:10px;">
                                <span class=badge>{adr.status}</span>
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
                }).collect_view()}
            </div>

            <Show when=move || selected_adr.get().is_some() fallback=|| ()>
                {move || {
                    let Some(adr) = selected_adr.get() else {
                        return ().into_any();
                    };
                    view! {
                        <div class="modal-backdrop" on:click=move |_| set_selected_adr.set(None)>
                            <div class="modal-sheet anim-sheet" on:click=move |ev| ev.stop_propagation()>
                                <div class="t-meta mono">{format!("{} · {}", adr.id, adr.owner)}</div>
                                <h3 class="t-title-2" style="margin-top:4px;">{adr.title}</h3>
                                <div class="grid-2" style="margin-top:16px;">
                                    <div class="apple-card" style="background:var(--green-tint);">
                                        <div class="t-meta" style="color:var(--green-text);">"Policy"</div>
                                        <div class="mono" style="font-size:13px;margin-top:6px;">{adr.decision_text}</div>
                                    </div>
                                    <div class="apple-card" style="background:var(--red-tint);">
                                        <div class="t-meta" style="color:var(--red-text);">"Observed"</div>
                                        <div class="mono" style="font-size:13px;margin-top:6px;">{adr.runtime_text}</div>
                                    </div>
                                </div>
                                <div style="display:flex;justify-content:flex-end;margin-top:20px;">
                                    <button class="btn btn-primary" on:click=move |_| set_selected_adr.set(None)>"Done"</button>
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
    audit_logs: ReadSignal<Vec<AuditEntry>>,
    sound_enabled: ReadSignal<bool>,
    on_request_approve: Callback<RecommendedAction>,
) -> impl IntoView {
    view! {
        <div class="anim-enter grid-split">
            <div class="apple-card">
                <h2 class="t-headline" style="margin-bottom:12px;">"Pending"</h2>
                <div class="apple-list" style="border:0;box-shadow:none;">
                    <For
                        each=move || actions.get()
                        key=|a| a.id
                        children=move |act| {
                            let aid = act.id.to_string();
                            let done = move || completed_action_ids.get().contains(&aid);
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
                                        when=move || !done()
                                        fallback=|| view! { <span class="badge badge-green">"Done"</span> }
                                    >
                                        <button
                                            class="btn btn-primary"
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
                <h2 class="t-headline" style="margin-bottom:12px;">"Log"</h2>
                <div class="apple-list" style="border:0;box-shadow:none;">
                    <For
                        each=move || audit_logs.get()
                        key=|l| l.id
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
) -> impl IntoView {
    view! {
        <div class="anim-enter" style="max-width:640px;display:flex;flex-direction:column;gap:20px;">
            <div>
                <div class="apple-section-header">"Controls"</div>
                <div class="apple-list">
                    <div class="apple-list-row">
                        <span style="font-size:14px;font-weight:500;">"Tactile audio"</span>
                        <button
                            class="apple-switch"
                            role="switch"
                            attr:aria-checked=move || sound_enabled.get().to_string()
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
                            attr:aria-checked=move || sandbox_mode.get().to_string()
                            aria-label="Sandbox mode"
                            on:click=move |_| {
                                play_sound(SoundEffect::Toggle, sound_enabled.get());
                                set_sandbox_mode.update(|v| *v = !*v);
                            }
                        ></button>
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
