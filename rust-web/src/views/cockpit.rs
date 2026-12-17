use leptos::prelude::*;

use crate::audio::{play_sound, SoundEffect};
use crate::components::{ReadinessGauge, SeverityBadge};
use crate::data::{
    graph_edges, graph_nodes, initial_decisions, service_health_rows, ArchDecision, AuditEntry,
    RecommendedAction, RiskItem, ScreenId, Severity,
};

#[component]
pub fn CockpitView(
    screen: ReadSignal<ScreenId>,
    set_screen: WriteSignal<ScreenId>,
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
                    set_screen=set_screen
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
                    set_screen=set_screen
                />
            }.into_any(),
            ScreenId::Graph => view! {
                <GraphScreen
                    risks=risks
                    set_selected_risk_id=set_selected_risk_id
                    set_screen=set_screen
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
                <DecisionsScreen
                    sound_enabled=sound_enabled
                />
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
    set_screen: WriteSignal<ScreenId>,
    set_selected_risk_id: WriteSignal<String>,
    sound_enabled: ReadSignal<bool>,
) -> impl IntoView {
    let services = service_health_rows();
    let crit_count = Signal::derive(move || {
        risks.get().iter().filter(|r| r.severity == Severity::Critical).count()
    });

    view! {
        <div class="anim-enter" style="display:flex;flex-direction:column;gap:20px;">
            // Top KPI Strip
            <div class="grid-4">
                <div class="apple-card">
                    <div class="t-eyebrow">"Readiness Gate"</div>
                    <div style="font-size:30px;font-weight:700;margin-top:6px;font-variant-numeric:tabular-nums;">
                        {move || format!("{}%", readiness_score.get())}
                    </div>
                    <div class="t-sub" style="margin-top:4px;">"Target threshold: 85%"</div>
                </div>
                <div class="apple-card">
                    <div class="t-eyebrow">"Critical Blockers"</div>
                    <div style="font-size:30px;font-weight:700;margin-top:6px;color:var(--red);font-variant-numeric:tabular-nums;">
                        {move || crit_count.get()}
                    </div>
                    <div class="t-sub" style="margin-top:4px;">"Tier-0 release holds"</div>
                </div>
                <div class="apple-card">
                    <div class="t-eyebrow">"ADR Conflicts"</div>
                    <div style="font-size:30px;font-weight:700;margin-top:6px;color:var(--orange);">"2"</div>
                    <div class="t-sub" style="margin-top:4px;">"ADR-014, ADR-019"</div>
                </div>
                <div class="apple-card">
                    <div class="t-eyebrow">"Runtime Engine"</div>
                    <div style="font-size:30px;font-weight:700;margin-top:6px;color:var(--green);">"Wasm"</div>
                    <div class="t-sub" style="margin-top:4px;">"Zero-copy Rust core"</div>
                </div>
            </div>

            // Main Split: Gauge + Blockers
            <div class="grid-split">
                <div class="apple-card" style="display:flex;flex-direction:column;justify-content:space-between;">
                    <div>
                        <div class="t-eyebrow">"Release 2.8.0"</div>
                        <h2 class="t-title-2" style="margin-top:4px;">"Launch Readiness"</h2>
                    </div>
                    <ReadinessGauge score=readiness_score />
                    <div style="display:flex;gap:8px;justify-content:center;margin-top:10px;">
                        <button
                            class="btn btn-primary"
                            on:click=move |_| {
                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                set_screen.set(ScreenId::Readiness);
                            }
                        >
                            "Open Release Guardian"
                        </button>
                    </div>
                </div>

                <div class="apple-card">
                    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
                        <div>
                            <div class="t-eyebrow">"Active Signals"</div>
                            <h2 class="t-title-2" style="margin-top:4px;">"Top Correlated Blockers"</h2>
                        </div>
                        <button
                            class="btn btn-ghost"
                            on:click=move |_| {
                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                set_screen.set(ScreenId::Risks);
                            }
                        >
                            "View All →"
                        </button>
                    </div>

                    <div class="apple-list">
                        <For
                            each=move || risks.get()
                            key=|r| r.id
                            children=move |risk| {
                                let rid = risk.id.to_string();
                                view! {
                                    <button
                                        class="apple-list-row"
                                        style="width:100%;text-align:left;background:transparent;border:none;cursor:pointer;"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                            set_selected_risk_id.set(rid.clone());
                                            set_screen.set(ScreenId::Risks);
                                        }
                                    >
                                        <div style="min-width:0;padding-right:12px;">
                                            <div style="display:flex;align-items:center;gap:8px;">
                                                <span style="font-family:var(--font-mono);font-size:11.5px;font-weight:700;color:var(--accent);">
                                                    {risk.ticket}
                                                </span>
                                                <SeverityBadge severity=risk.severity />
                                            </div>
                                            <div style="font-size:14px;font-weight:600;color:var(--label);margin-top:4px;">
                                                {risk.title}
                                            </div>
                                            <div class="t-sub">{format!("{} • Owner: {}", risk.service, risk.owner)}</div>
                                        </div>
                                        <span style="color:var(--label-tertiary);font-size:18px;">"›"</span>
                                    </button>
                                }
                            }
                        />
                    </div>
                </div>
            </div>

            // Service Telemetry + Audit Stream
            <div class="grid-2">
                <div class="apple-card">
                    <div class="t-eyebrow" style="margin-bottom:10px;">"Service Telemetry"</div>
                    <div class="apple-list">
                        {services.into_iter().map(|svc| {
                            let badge = if svc.readiness >= 90 { "badge badge-green" } else if svc.readiness >= 80 { "badge badge-orange" } else { "badge badge-red" };
                            view! {
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:14px;font-weight:600;">{svc.name}</div>
                                        <div class="t-sub">{format!("p99 {}ms • Err {}", svc.latency_ms, svc.error_rate)}</div>
                                    </div>
                                    <span class=badge>{format!("{}% • {}", svc.readiness, svc.status)}</span>
                                </div>
                            }
                        }).collect_view()}
                    </div>
                </div>

                <div class="apple-card">
                    <div class="t-eyebrow" style="margin-bottom:10px;">"Recent Audit Trail"</div>
                    <div class="apple-list">
                        <For
                            each=move || audit_logs.get()
                            key=|log| log.id
                            children=move |log| {
                                view! {
                                    <div class="apple-list-row">
                                        <div>
                                            <div style="font-size:13.5px;font-weight:600;">{log.action}</div>
                                            <div class="t-sub">{format!("{} • {} • {}", log.timestamp, log.actor, log.target)}</div>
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
    set_screen: WriteSignal<ScreenId>,
) -> impl IntoView {
    let (filter, set_filter) = signal("ALL".to_string());
    let (query, set_query) = signal(String::new());

    let filtered_risks = Signal::derive(move || {
        let f = filter.get();
        let q = query.get().to_lowercase();
        risks
            .get()
            .into_iter()
            .filter(|r| {
                let matches_sev = match f.as_str() {
                    "CRITICAL" => r.severity == Severity::Critical,
                    "HIGH" => r.severity == Severity::High,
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
                    {["ALL", "CRITICAL", "HIGH"].into_iter().map(|key| {
                        let k = key.to_string();
                        let k2 = k.clone();
                        view! {
                            <button
                                class:active=move || filter.get() == k
                                on:click=move |_| {
                                    play_sound(SoundEffect::Click, sound_enabled.get());
                                    set_filter.set(k2.clone());
                                }
                            >
                                {key}
                            </button>
                        }
                    }).collect_view()}
                </div>

                <input
                    class="input-field"
                    style="max-width:260px;"
                    type="search"
                    placeholder="Filter ticket, service..."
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
                                    style="width:100%;text-align:left;border:none;cursor:pointer;"
                                    style:background=move || if selected_risk_id.get() == rid_cmp { "var(--accent-soft)" } else { "transparent" }
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Click, sound_enabled.get());
                                        set_selected_risk_id.set(rid.clone());
                                    }
                                >
                                    <div>
                                        <div style="display:flex;align-items:center;gap:8px;">
                                            <span style="font-family:var(--font-mono);font-size:11.5px;font-weight:700;color:var(--accent);">
                                                {risk.ticket}
                                            </span>
                                            <SeverityBadge severity=risk.severity />
                                        </div>
                                        <div style="font-size:14px;font-weight:600;color:var(--label);margin-top:4px;">
                                            {risk.title}
                                        </div>
                                        <div class="t-sub">{format!("{} • Risk Score {}/100", risk.service, risk.score)}</div>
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
                                    <span style="font-family:var(--font-mono);font-size:12px;font-weight:700;color:var(--accent);">
                                        {format!("{} • {}", r.ticket, r.domain)}
                                    </span>
                                    <SeverityBadge severity=r.severity />
                                </div>
                                <h2 class="t-title-2" style="margin-top:8px;">{r.title}</h2>
                                <p class="t-sub" style="margin-top:8px;line-height:1.55;">{r.summary}</p>

                                <div class="apple-list" style="margin-top:16px;">
                                    <div class="apple-list-row">
                                        <div>
                                            <div class="t-eyebrow">"Source A"</div>
                                            <div style="font-size:13.5px;font-weight:500;margin-top:2px;">{r.source_a}</div>
                                        </div>
                                    </div>
                                    <div class="apple-list-row">
                                        <div>
                                            <div class="t-eyebrow">"Source B"</div>
                                            <div style="font-size:13.5px;font-weight:500;margin-top:2px;">{r.source_b}</div>
                                        </div>
                                    </div>
                                    <div class="apple-list-row">
                                        <div>
                                            <div class="t-eyebrow">"Root Cause"</div>
                                            <div style="font-size:13.5px;margin-top:2px;">{r.root_cause}</div>
                                        </div>
                                    </div>
                                    <div class="apple-list-row">
                                        <div>
                                            <div class="t-eyebrow">"Recommended Mitigation"</div>
                                            <div style="font-size:13.5px;color:var(--green);font-weight:600;margin-top:2px;">{r.mitigation}</div>
                                        </div>
                                    </div>
                                </div>

                                <div style="margin-top:16px;display:flex;gap:10px;">
                                    <button
                                        class="btn btn-primary"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            set_screen.set(ScreenId::Investigator);
                                        }
                                    >
                                        "Trace in AI Investigator"
                                    </button>
                                    <button
                                        class="btn btn-secondary"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            set_screen.set(ScreenId::Actions);
                                        }
                                    >
                                        "Stage Fix"
                                    </button>
                                </div>
                            </div>
                        }.into_any(),
                        None => view! { <div class="t-sub">"No matching risks."</div> }.into_any(),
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
    set_screen: WriteSignal<ScreenId>,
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
                    <div>
                        <div class="t-eyebrow">"Blast Radius"</div>
                        <h2 class="t-title-2" style="margin-top:4px;">"Interactive Service Topology"</h2>
                    </div>
                    <span class="badge badge-red">"2 Blocked Paths"</span>
                </div>

                <svg viewBox="0 0 800 300" style="width:100%;height:auto;background:var(--bg-grouped);border-radius:14px;border:1px solid var(--border-subtle);">
                    {edges.into_iter().map(|edge| {
                        let from = nodes.iter().find(|n| n.id == edge.from).unwrap();
                        let to = nodes.iter().find(|n| n.id == edge.to).unwrap();
                        let stroke = if edge.critical { "var(--red)" } else { "var(--border)" };
                        let width = if edge.critical { "2.2" } else { "1.5" };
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
                                    stroke-width=width
                                    stroke-dasharray=if edge.critical { "6 4" } else { "none" }
                                />
                                <text
                                    x=mx
                                    y=my
                                    text-anchor="middle"
                                    style="font-size:10px;fill:var(--label-secondary);font-weight:600;"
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
                        let fill = match node.health {
                            "Blocked" => "var(--red-soft)",
                            "Degraded" | "Warning" | "Hold" => "var(--orange-soft)",
                            _ => "var(--green-soft)",
                        };
                        let stroke = match node.health {
                            "Blocked" => "var(--red)",
                            "Degraded" | "Warning" | "Hold" => "var(--orange)",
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
                                    x=node.x - 66
                                    y=node.y - 26
                                    width="132"
                                    height="52"
                                    rx="12"
                                    fill=fill
                                    stroke=move || if selected_node_id.get() == nid_cmp { "var(--accent)" } else { stroke }
                                    stroke-width=move || if selected_node_id.get() == nid_cmp_w { "2.5" } else { "1.5" }
                                />
                                <text x=node.x y=node.y - 3 text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--label);">
                                    {node.label}
                                </text>
                                <text x=node.x y=node.y + 13 text-anchor="middle" style="font-size:10px;font-weight:600;fill:var(--label-secondary);">
                                    {format!("{} • {}", node.kind, node.health)}
                                </text>
                            </g>
                        }
                    }).collect_view()}
                </svg>
            </div>

            <div class="apple-card">
                <div class="t-eyebrow">"Selected Node"</div>
                {move || match active_node.get() {
                    Some(n) => {
                        let linked = n.risk_id.and_then(|rid| risks.get().into_iter().find(|r| r.id == rid));
                        view! {
                            <div style="margin-top:8px;">
                                <h3 class="t-title-2">{n.label}</h3>
                                <div style="margin-top:8px;display:flex;gap:8px;">
                                    <span class="badge badge-neutral">{n.kind}</span>
                                    <span class="badge badge-orange">{n.health}</span>
                                </div>
                                {match linked {
                                    Some(r) => {
                                        let rid = r.id.to_string();
                                        view! {
                                            <div class="apple-card" style="margin-top:16px;background:var(--bg-grouped);">
                                                <div class="t-eyebrow">{r.ticket}</div>
                                                <div style="font-size:14px;font-weight:600;margin-top:4px;">{r.title}</div>
                                                <p class="t-sub" style="margin-top:6px;">{r.summary}</p>
                                                <button
                                                    class="btn btn-primary"
                                                    style="margin-top:12px;"
                                                    on:click=move |_| {
                                                        play_sound(SoundEffect::Tab, sound_enabled.get());
                                                        set_selected_risk_id.set(rid.clone());
                                                        set_screen.set(ScreenId::Risks);
                                                    }
                                                >
                                                    "Inspect Blocker →"
                                                </button>
                                            </div>
                                        }.into_any()
                                    },
                                    None => view! {
                                        <p class="t-sub" style="margin-top:14px;">"No active blockers linked to this node."</p>
                                    }.into_any(),
                                }}
                            </div>
                        }.into_any()
                    },
                    None => view! { <div class="t-sub">"Select a node."</div> }.into_any(),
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
                    <div class="t-eyebrow">"What-If Sandbox"</div>
                    <h2 class="t-title-2" style="margin-top:4px;">"Simulate Remediation Impact"</h2>
                    <p class="t-sub" style="margin-top:6px;">"Toggle candidate risk mitigations to preview CAB gate eligibility."</p>

                    <div class="apple-list" style="margin-top:14px;">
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
                                            <div style="font-size:14px;font-weight:600;">
                                                {format!("{} — {}", risk.ticket, risk.service)}
                                            </div>
                                            <div class="t-sub">{format!("+{} pts • {}", risk.impact_delta, risk.mitigation)}</div>
                                        </div>
                                        <button
                                            class="apple-switch"
                                            class:on=is_on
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
                                }
                            }
                        />
                    </div>
                </div>

                <div class="apple-card" style="text-align:center;">
                    <div class="t-eyebrow">"Projected Gate Index"</div>
                    <ReadinessGauge score=simulated_score />
                    <div style="margin-top:10px;display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
                        <span class="badge badge-neutral">{move || format!("Live: {}%", readiness_score.get())}</span>
                        <span class="badge badge-blue">{move || format!("Projected: {}%", simulated_score.get())}</span>
                    </div>
                    <button
                        class="btn btn-primary"
                        style="margin-top:16px;"
                        on:click=move |_| {
                            play_sound(SoundEffect::Click, sound_enabled.get());
                            set_cab_open.set(true);
                        }
                    >
                        {move || if cab_signed.get() { "CAB Attestation Signed ✓" } else { "Open CAB Attestation" }}
                    </button>
                </div>
            </div>

            <div class="apple-card">
                <div class="t-eyebrow" style="margin-bottom:10px;">"Executable Remediation Queue"</div>
                <div class="apple-list">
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
                                        <div style="font-size:14px;font-weight:600;">{act.title}</div>
                                        <div class="t-sub">{format!("{} • {}", act.target, act.delta)}</div>
                                    </div>
                                    <Show
                                        when=move || !done()
                                        fallback=|| view! { <span class="badge badge-green">"Executed"</span> }
                                    >
                                        <button
                                            class="btn btn-secondary"
                                            on:click=move |_| on_request_approve.run(act_stored.get_value())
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

            <Show when=move || cab_open.get() fallback=|| ()>
                <div class="modal-backdrop" on:click=move |_| set_cab_open.set(false)>
                    <div class="modal-sheet anim-sheet" on:click=move |ev| ev.stop_propagation()>
                        <div class="t-eyebrow">"Change Advisory Board"</div>
                        <h3 class="t-title-2" style="margin-top:4px;">"Release 2.8.0 Attestation"</h3>
                        <p class="t-sub" style="margin-top:8px;line-height:1.5;">
                            "Attesting records the current Rust/Wasm telemetry snapshot, ADR compliance state, and simulated delta into the immutable release ledger."
                        </p>
                        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:18px;">
                            <button class="btn btn-secondary" on:click=move |_| set_cab_open.set(false)>"Close"</button>
                            <button
                                class="btn btn-primary"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Success, sound_enabled.get());
                                    set_cab_signed.set(true);
                                    set_cab_open.set(false);
                                }
                            >
                                "Sign Attestation"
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
    let (step_count, set_step_count) = signal(4usize);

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
                                    class:active=move || selected_risk_id.get() == rid_cmp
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
                    class="btn btn-primary"
                    on:click=move |_| {
                        play_sound(SoundEffect::Success, sound_enabled.get());
                        set_step_count.set(4);
                    }
                >
                    "Re-run 4-Step Trace"
                </button>
            </div>

            {move || match active_risk.get() {
                Some(r) => {
                    let steps = vec![
                        ("01. Signal Ingestion", format!("Ingested {} and {} into correlation graph.", r.source_a, r.source_b)),
                        ("02. Cross-System Join", format!("Matched entity {} ({}) with owner {}.", r.service, r.domain, r.owner)),
                        ("03. Root-Cause Isolation", r.root_cause.to_string()),
                        ("04. Deterministic Remediation", r.mitigation.to_string()),
                    ];
                    view! {
                        <div class="apple-card">
                            <div class="t-eyebrow">{format!("Autonomous Trace • {}", r.ticket)}</div>
                            <h2 class="t-title-2" style="margin-top:4px;">{r.title}</h2>

                            <div style="display:grid;gap:12px;margin-top:16px;">
                                {steps.into_iter().take(step_count.get()).map(|(label, body)| {
                                    view! {
                                        <div style="padding:14px;border-radius:12px;background:var(--bg-grouped);border:1px solid var(--border-subtle);">
                                            <div style="font-size:12px;font-weight:700;color:var(--accent);">{label}</div>
                                            <div style="font-size:14px;margin-top:4px;line-height:1.5;">{body}</div>
                                        </div>
                                    }
                                }).collect_view()}
                            </div>
                        </div>
                    }.into_any()
                },
                None => view! { <div class="t-sub">"No risk selected."</div> }.into_any(),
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
            <div class="grid-3">
                {decisions.into_iter().map(|adr| {
                    let adr_click = adr.clone();
                    let badge = if adr.status.contains("Conflict") { "badge badge-red" } else { "badge badge-orange" };
                    view! {
                        <div class="apple-card anim-hover-lift" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
                            <div>
                                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                                    <span style="font-family:var(--font-mono);font-size:12px;font-weight:700;color:var(--accent);">{adr.id}</span>
                                    <span class=badge>{adr.status}</span>
                                </div>
                                <h3 class="t-headline" style="margin-top:8px;">{adr.title}</h3>
                                <p class="t-sub" style="margin-top:6px;line-height:1.5;">{adr.decision_text}</p>
                            </div>
                            <button
                                class="btn btn-secondary"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Click, sound_enabled.get());
                                    set_selected_adr.set(Some(adr_click.clone()));
                                }
                            >
                                "Inspect Conflict Diff"
                            </button>
                        </div>
                    }
                }).collect_view()}
            </div>

            <Show when=move || selected_adr.get().is_some() fallback=|| ()>
                {move || {
                    let adr = selected_adr.get().unwrap();
                    view! {
                        <div class="modal-backdrop" on:click=move |_| set_selected_adr.set(None)>
                            <div class="modal-sheet anim-sheet" on:click=move |ev| ev.stop_propagation()>
                                <div class="t-eyebrow">{format!("{} • {}", adr.id, adr.owner)}</div>
                                <h3 class="t-title-2" style="margin-top:4px;">{adr.title}</h3>
                                <div class="grid-2" style="margin-top:14px;">
                                    <div class="apple-card" style="background:var(--green-soft);">
                                        <div class="t-eyebrow" style="color:var(--green);">"Ratified ADR Policy"</div>
                                        <p style="font-size:13.5px;margin-top:6px;line-height:1.5;">{adr.decision_text}</p>
                                    </div>
                                    <div class="apple-card" style="background:var(--red-soft);">
                                        <div class="t-eyebrow" style="color:var(--red);">"Observed Runtime / PR"</div>
                                        <p style="font-size:13.5px;margin-top:6px;line-height:1.5;">{adr.runtime_text}</p>
                                    </div>
                                </div>
                                <div style="display:flex;justify-content:flex-end;margin-top:16px;">
                                    <button class="btn btn-primary" on:click=move |_| set_selected_adr.set(None)>"Done"</button>
                                </div>
                            </div>
                        </div>
                    }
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
                <div class="t-eyebrow">"Mutating Operations"</div>
                <h2 class="t-title-2" style="margin-top:4px;margin-bottom:12px;">"Action Center"</h2>

                <div class="apple-list">
                    <For
                        each=move || actions.get()
                        key=|a| a.id
                        children=move |act| {
                            let aid = act.id.to_string();
                            let done = move || completed_action_ids.get().contains(&aid);
                            let act_stored = StoredValue::new(act.clone());
                            view! {
                                <div class="apple-list-row">
                                    <div style="padding-right:12px;">
                                        <div style="display:flex;align-items:center;gap:8px;">
                                            <span style="font-size:14px;font-weight:600;">{act.title}</span>
                                            <SeverityBadge severity=act.priority />
                                        </div>
                                        <div class="t-sub" style="margin-top:4px;">{act.description}</div>
                                        <div class="t-sub" style="margin-top:4px;color:var(--accent);">{format!("{} • {}", act.target, act.delta)}</div>
                                    </div>
                                    <Show
                                        when=move || !done()
                                        fallback=|| view! { <span class="badge badge-green">"Executed ✓"</span> }
                                    >
                                        <button
                                            class="btn btn-primary"
                                            on:click=move |_| {
                                                play_sound(SoundEffect::Click, sound_enabled.get());
                                                on_request_approve.run(act_stored.get_value());
                                            }
                                        >
                                            "Review & Run"
                                        </button>
                                    </Show>
                                </div>
                            }
                        }
                    />
                </div>
            </div>

            <div class="apple-card">
                <div class="t-eyebrow" style="margin-bottom:10px;">"Execution Audit Log"</div>
                <div class="apple-list">
                    <For
                        each=move || audit_logs.get()
                        key=|l| l.id
                        children=move |log| {
                            view! {
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:13.5px;font-weight:600;">{log.action}</div>
                                        <div class="t-sub">{format!("{} • {}", log.timestamp, log.target)}</div>
                                    </div>
                                    <span class="badge badge-green">{log.outcome}</span>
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
        <div class="anim-enter" style="max-width:720px;display:flex;flex-direction:column;gap:18px;">
            <div>
                <div class="apple-section-header">"Experience & Audio"</div>
                <div class="apple-list">
                    <div class="apple-list-row">
                        <div style="display:flex;align-items:center;gap:12px;">
                            <span class="apple-list-row-icon" style="background:var(--accent);">"♪"</span>
                            <div>
                                <div style="font-size:14.5px;font-weight:600;">"Tactile Web Audio"</div>
                                <div class="t-sub">"Native Rust/Wasm AudioContext micro-interactions"</div>
                            </div>
                        </div>
                        <button
                            class="apple-switch"
                            class:on=move || sound_enabled.get()
                            on:click=move |_| {
                                let next = !sound_enabled.get();
                                set_sound_enabled.set(next);
                                play_sound(SoundEffect::Toggle, next);
                            }
                        ></button>
                    </div>
                    <div class="apple-list-row">
                        <div style="display:flex;align-items:center;gap:12px;">
                            <span class="apple-list-row-icon" style="background:var(--orange);">"⌘"</span>
                            <div>
                                <div style="font-size:14.5px;font-weight:600;">"Sandbox Dry-Run Mode"</div>
                                <div class="t-sub">"Simulate GitHub, Jira & Slack mutations locally"</div>
                            </div>
                        </div>
                        <button
                            class="apple-switch"
                            class:on=move || sandbox_mode.get()
                            on:click=move |_| {
                                play_sound(SoundEffect::Toggle, sound_enabled.get());
                                set_sandbox_mode.update(|v| *v = !*v);
                            }
                        ></button>
                    </div>
                </div>
            </div>

            <div>
                <div class="apple-section-header">"System Diagnostics"</div>
                <div class="apple-list">
                    <div class="apple-list-row">
                        <span style="font-size:14px;font-weight:600;">"Frontend Runtime"</span>
                        <span class="badge badge-blue">"Rust + Leptos 0.7 (wasm32)"</span>
                    </div>
                    <div class="apple-list-row">
                        <span style="font-size:14px;font-weight:600;">"Appearance"</span>
                        <span class="badge badge-neutral">"Automatic System Light / Dark"</span>
                    </div>
                </div>
            </div>
        </div>
    }
}
