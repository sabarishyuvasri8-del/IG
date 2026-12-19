use leptos::prelude::*;

use crate::audio::{play_sound, SoundEffect};
use crate::components::ReadinessGauge;
use crate::data::{RecommendedAction, RiskItem, ScreenId};
use crate::icons::{IconKind, LineIcon};
use crate::scene::{dispose_scene, mount_scene, update_scene};

#[component]
pub fn LandingPage(
    risks: ReadSignal<Vec<RiskItem>>,
    actions: ReadSignal<Vec<RecommendedAction>>,
    on_open_mcp: Callback<()>,
    on_enter_cockpit: Callback<ScreenId>,
    on_select_risk: Callback<String>,
    on_trace_risk: Callback<String>,
    on_request_approve: Callback<RecommendedAction>,
    on_open_cmd: Callback<()>,
    what_if_ids: ReadSignal<Vec<String>>,
    set_what_if_ids: WriteSignal<Vec<String>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    projected_score: Signal<i32>,
    sound_enabled: ReadSignal<bool>,
    set_sound_enabled: WriteSignal<bool>,
    is_light: ReadSignal<bool>,
    set_is_light: WriteSignal<bool>,
    on_reset: Callback<()>,
) -> impl IntoView {
    let (active_node, set_active_node) = signal("auth".to_string());
    let (active_step, set_active_step) = signal(0usize);

    // Mount the Three.js scene once the canvas renders, and dispose cleanly on exit to Cockpit
    let mounted_once = StoredValue::new(false);
    Effect::new(move |_| {
        let score = projected_score.get();
        let mut resolved = completed_action_ids.get();
        // Mirror active what-if simulations onto the 3D gyroscope rings & orbital filaments
        let sim = what_if_ids.get();
        for (risk_id, act_id) in [("r1", "act-1"), ("r2", "act-2"), ("r3", "act-3"), ("r4", "act-4")] {
            if sim.contains(&risk_id.to_string()) && !resolved.contains(&act_id.to_string()) {
                resolved.push(act_id.to_string());
            }
        }
        let node = active_node.get();
        let step = active_step.get();
        if !mounted_once.get_value() {
            mounted_once.set_value(true);
            mount_scene("sentinel-3d-canvas", score, &resolved, &node, step);
        } else {
            update_scene(score, &resolved, &node, step);
        }
    });

    on_cleanup(move || {
        dispose_scene();
    });

    let is_resolved = move |act_id: &'static str| {
        completed_action_ids.get().contains(&act_id.to_string())
    };
    let is_sim_or_done = move |act_id: &'static str, risk_id: &'static str| {
        is_resolved(act_id) || what_if_ids.get().contains(&risk_id.to_string())
    };

    let active_blocker_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        ["act-1", "act-2", "act-3", "act-4"]
            .iter()
            .filter(|id| !done.contains(&id.to_string()))
            .count()
    });

    let adr_drift_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        ["act-1", "act-2"]
            .iter()
            .filter(|id| !done.contains(&id.to_string()))
            .count()
    });

    let toggle_sim = move |risk_id: &'static str| {
        play_sound(SoundEffect::Toggle, sound_enabled.get());
        set_what_if_ids.update(|list| {
            let key = risk_id.to_string();
            if let Some(pos) = list.iter().position(|x| x == &key) {
                list.remove(pos);
            } else {
                list.push(key);
            }
        });
    };

    let pipeline = [
        (
            "01",
            "Ingest",
            "PR #482 · Jira · ADR-014",
            "Pulls config diffs, Jira blocker chains, ADR policy ceilings, and canary traces into a typed in-memory graph.",
            "18 ms parse",
            ScreenId::Overview,
        ),
        (
            "02",
            "Correlate",
            "Active release blockers",
            "Joins pull requests against active policies to surface exact conflicts with owners and severity scoring.",
            "4 signals",
            ScreenId::Risks,
        ),
        (
            "03",
            "Map",
            "6-node blast radius",
            "Traces upstream ingress and downstream external payment edges to show which Tier-0 services are gated.",
            "2 Tier-0 paths",
            ScreenId::Graph,
        ),
        (
            "04",
            "Simulate",
            "What-if readiness gate",
            "Tests candidate fixes locally in the Wasm engine before modifying repositories, tickets, or cluster configs.",
            "85% threshold",
            ScreenId::Readiness,
        ),
        (
            "05",
            "Execute",
            "Audited mutations",
            "Generates reviewable JSON payloads, logs every operator decision, and updates readiness across every screen.",
            "Clipboard export",
            ScreenId::Actions,
        ),
    ];

    let integrations = [
        ("Source control", "GitHub · Bitbucket", "Diffs TOML, YAML, and GraphQL schema files on every PR.", "PR #482 · #491", "Synced", ScreenId::Risks),
        ("Issue tracker", "Jira", "Maps blocker dependencies, component owners, and release tags.", "PAY-209 · QA-88", "Live", ScreenId::Risks),
        ("Decision records", "Confluence ADRs", "Compares ratified TTL, retry, and budget policies against code.", "ADR-014 · 019 · 022", "Enforced", ScreenId::Decisions),
        ("Runtime probes", "Datadog · CI", "Tracks p99 subgraph latency, error rates, and canary headers.", "deploy.yml · 42 ms", "Healthy", ScreenId::Graph),
    ];

    let orbital_nodes = [
        ("edge", "API Edge", Some("act-3"), "r3"),
        ("auth", "Auth", Some("act-1"), "r1"),
        ("billing", "Billing", Some("act-2"), "r2"),
        ("ledger", "Ledger", None, "r1"),
        ("stripe", "Stripe", Some("act-2"), "r2"),
        ("release", "2.8.0", Some("act-4"), "r4"),
    ];

    let footer_links = [
        ("Overview", ScreenId::Overview),
        ("Risks", ScreenId::Risks),
        ("Topology", ScreenId::Graph),
        ("Release gate", ScreenId::Readiness),
        ("Trace", ScreenId::Investigator),
        ("Decisions", ScreenId::Decisions),
        ("Actions", ScreenId::Actions),
        ("Settings", ScreenId::Settings),
    ];

    view! {
        <div class="landing-3d-shell">
            // Full-bleed shared Three.js WebGL Stage (choreographed by scroll + live Leptos signals)
            <div class="sentinel-canvas-wrap" aria-hidden="true">
                <canvas id="sentinel-3d-canvas"></canvas>
            </div>
            <div class="sentinel-canvas-scrim" aria-hidden="true"></div>
            <div class="scroll-progress" aria-hidden="true"></div>

            <div class="landing-foreground">
                // Optical Liquid Glass refraction filter (inline SVG, 0px layout footprint)
                <svg width="0" height="0" style="position:absolute;pointer-events:none;" aria-hidden="true">
                    <defs>
                        <filter id="sentinel-liquid-refract" x="-8%" y="-20%" width="116%" height="140%" color-interpolation-filters="sRGB">
                            <feTurbulence type="fractalNoise" baseFrequency="0.014 0.038" numOctaves="2" seed="7" result="noise" />
                            <feGaussianBlur in="noise" stdDeviation="1.4" result="smoothNoise" />
                            <feDisplacementMap in="SourceGraphic" in2="smoothNoise" scale="11" xChannelSelector="R" yChannelSelector="G" />
                        </filter>
                    </defs>
                </svg>

                // Pure Liquid Glass Floating Navigation Bar (fixed at top, never scrolls away)
                <header style="position:fixed;top:12px;left:0;right:0;z-index:50;padding:0 16px;pointer-events:none;">
                    <div
                        class="liquid-glass-nav"
                        style="max-width:1120px;margin:0 auto;border-radius:var(--r-pill);padding:6px 8px 6px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;pointer-events:auto;"
                    >
                        <button
                            class="brand-btn"
                            title="Scroll to top"
                            on:click=move |_| {
                                play_sound(SoundEffect::Click, sound_enabled.get());
                                if let Some(win) = web_sys::window() {
                                    win.scroll_to_with_x_and_y(0.0, 0.0);
                                }
                            }
                        >
                            <span class="brand-mark">
                                <LineIcon kind=IconKind::Mark />
                            </span>
                            <span style="font-size:15px;font-weight:600;letter-spacing:-0.01em;">"SENTINEL"</span>
                            <span class="t-meta mono" style="display:inline-flex;align-items:center;gap:5px;">
                                <span
                                    class="status-dot"
                                    style:background={move || if projected_score.get() >= 85 { "var(--green)" } else { "var(--orange)" }}
                                ></span>
                                "2.8.0"
                            </span>
                        </button>

                        <div class="apple-segmented" role="group" aria-label="Surface mode">
                            <button
                                aria-pressed="true"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    if let Some(win) = web_sys::window() {
                                        win.scroll_to_with_x_and_y(0.0, 0.0);
                                    }
                                }
                            >
                                "Overview"
                            </button>
                            <button
                                aria-pressed="false"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Overview);
                                }
                            >
                                "Cockpit"
                            </button>
                        </div>

                        <div style="display:flex;align-items:center;gap:4px;">
                            <button
                                class="icon-btn"
                                title="Toggle white/dark theme"
                                aria-label="Toggle theme"
                                on:click=move |_| {
                                    let next = !is_light.get();
                                    set_is_light.set(next);
                                    play_sound(SoundEffect::Toggle, sound_enabled.get());
                                }
                            >
                                <Show
                                    when=move || is_light.get()
                                    fallback=|| view! { <LineIcon kind=IconKind::Sun /> }
                                >
                                    <LineIcon kind=IconKind::Moon />
                                </Show>
                            </button>
                            <button
                                class="icon-btn"
                                title="Command palette (⌘K)"
                                aria-label="Open command palette"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Click, sound_enabled.get());
                                    on_open_cmd.run(());
                                }
                            >
                                <LineIcon kind=IconKind::Search />
                            </button>
                            <button
                                class="icon-btn"
                                title="Toggle audio"
                                aria-label="Toggle audio"
                                on:click=move |_| {
                                    let next = !sound_enabled.get();
                                    set_sound_enabled.set(next);
                                    play_sound(SoundEffect::Toggle, next);
                                }
                            >
                                <Show
                                    when=move || sound_enabled.get()
                                    fallback=|| view! { <LineIcon kind=IconKind::VolumeOff /> }
                                >
                                    <LineIcon kind=IconKind::VolumeOn />
                                </Show>
                            </button>
                            <button
                                class="btn btn-primary"
                                style="border-radius:var(--r-pill);padding:0 16px;"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Success, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Overview);
                                }
                            >
                                <span>"Launch"</span>
                                <LineIcon kind=IconKind::ArrowRight />
                            </button>
                        </div>
                    </div>
                </header>

                <main style="max-width:1120px;margin:0 auto;padding:0 24px 80px;">
                    // Section 1: Centered Monumental Brand Hero with keynote letter motion & live particle distillation
                    <section class="hero-centered">
                        <div class="hero-eyebrow anim-enter">
                            <span
                                class="status-dot"
                                style:background={move || if projected_score.get() >= 85 { "var(--green)" } else { "var(--orange)" }}
                            ></span>
                            <span>"Release 2.8.0 · Verification Engine"</span>
                        </div>

                        <h1 class="hero-wordmark" aria-label="SENTINEL">
                            {["S", "E", "N", "T", "I", "N", "E", "L"]
                                .into_iter()
                                .enumerate()
                                .map(|(i, ch)| {
                                    view! {
                                        <span
                                            class="hero-wordmark-letter"
                                            style={format!("--i:{};", i)}
                                            aria-hidden="true"
                                        >
                                            {ch}
                                        </span>
                                    }
                                })
                                .collect_view()}
                        </h1>

                        <div class="hero-rule" aria-hidden="true"></div>

                        <p class="hero-tagline anim-enter anim-delay-2">
                            "Release certainty — distilled from pull requests, ADR policy ceilings, Jira blockers, and canary traces into one deterministic gate."
                        </p>

                        <div class="hero-actions anim-enter anim-delay-3">
                            <button
                                class="btn btn-primary btn-pill"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Success, sound_enabled.get());
                                    on_open_mcp.run(());
                                }
                            >
                                <span>"Open MCP server"</span>
                                <LineIcon kind=IconKind::ArrowRight />
                            </button>
                            <button
                                class="btn btn-secondary btn-pill"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Overview);
                                }
                            >
                                "See how it works"
                            </button>
                        </div>

                        <div class="hero-stats anim-enter anim-delay-4">
                            <div>
                                <div class="t-stat tabular">{move || active_blocker_count.get()}</div>
                                <div class="t-meta" style="margin-top:4px;">"Blockers"</div>
                            </div>
                            <div>
                                <div class="t-stat tabular">"6"</div>
                                <div class="t-meta" style="margin-top:4px;">"Tier-0 nodes"</div>
                            </div>
                            <div>
                                <div class="t-stat tabular">{move || adr_drift_count.get()}</div>
                                <div class="t-meta" style="margin-top:4px;">"ADR drifts"</div>
                            </div>
                            <div>
                                <div class="t-stat tabular">"85%"</div>
                                <div class="t-meta" style="margin-top:4px;">"Gate floor"</div>
                            </div>
                        </div>

                        // Centered Interactive Release Gate Card syncing straight into the Particle Field
                        <div id="gate" class="hero-gate-card anim-enter anim-delay-4">
                            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
                                <span class="t-headline">"Release 2.8.0 · Live gate"</span>
                                <div style="display:flex;align-items:center;gap:8px;">
                                    <Show
                                        when=move || !what_if_ids.get().is_empty() || !completed_action_ids.get().is_empty()
                                        fallback=|| ()
                                    >
                                        <button
                                            class="icon-btn"
                                            title="Reset simulation"
                                            aria-label="Reset simulation"
                                            on:click=move |_| {
                                                play_sound(SoundEffect::Click, sound_enabled.get());
                                                on_reset.run(());
                                            }
                                        >
                                            <LineIcon kind=IconKind::RotateCcw />
                                        </button>
                                    </Show>
                                    <span class="t-meta mono tabular">
                                        {move || format!("{}%", projected_score.get())}
                                    </span>
                                </div>
                            </div>

                            <div class="hero-gate-grid">
                                <div style="padding:4px 0;">
                                    <ReadinessGauge score=projected_score />
                                </div>

                                <div class="apple-list" style="background:var(--bg-grouped);">
                                    <div class="apple-list-row" style="padding:10px 12px;">
                                        <div>
                                            <div style="font-size:13px;font-weight:500;">"Auth TTL 24h"</div>
                                            <div class="t-meta mono">"AUTH-104 · +14%"</div>
                                        </div>
                                        <Show
                                            when=move || !is_resolved("act-1")
                                            fallback=|| view! { <span class="badge badge-green">"Done"</span> }
                                        >
                                            <button
                                                class="apple-switch"
                                                role="switch"
                                                aria-checked={move || is_sim_or_done("act-1", "r1").to_string()}
                                                aria-label="Auth TTL 24h"
                                                on:click=move |_| toggle_sim("r1")
                                            ></button>
                                        </Show>
                                    </div>

                                    <div class="apple-list-row" style="padding:10px 12px;">
                                        <div>
                                            <div style="font-size:13px;font-weight:500;">"Postgres idempotency"</div>
                                            <div class="t-meta mono">"PAY-209 · +11%"</div>
                                        </div>
                                        <Show
                                            when=move || !is_resolved("act-2")
                                            fallback=|| view! { <span class="badge badge-green">"Done"</span> }
                                        >
                                            <button
                                                class="apple-switch"
                                                role="switch"
                                                aria-checked={move || is_sim_or_done("act-2", "r2").to_string()}
                                                aria-label="Postgres idempotency"
                                                on:click=move |_| toggle_sim("r2")
                                            ></button>
                                        </Show>
                                    </div>

                                    <div class="apple-list-row" style="padding:10px 12px;">
                                        <div>
                                            <div style="font-size:13px;font-weight:500;">"Canary header"</div>
                                            <div class="t-meta mono">"QA-88 · +4%"</div>
                                        </div>
                                        <Show
                                            when=move || !is_resolved("act-4")
                                            fallback=|| view! { <span class="badge badge-green">"Done"</span> }
                                        >
                                            <button
                                                class="apple-switch"
                                                role="switch"
                                                aria-checked={move || is_sim_or_done("act-4", "r4").to_string()}
                                                aria-label="Canary header"
                                                on:click=move |_| toggle_sim("r4")
                                            ></button>
                                        </Show>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    // Section 2: Orbital Blast Radius Inspector synced straight to the 3D topology
                    <section class="grid-asymmetric scroll-reveal" style="margin-top:44px;">
                        <div class="spatial-card">
                            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;gap:12px;flex-wrap:wrap;">
                                <div>
                                    <h2 class="t-headline">"Orbital blast radius"</h2>
                                    <p class="t-meta" style="margin-top:4px;">"Select a node to inspect its service state and linked blocker"</p>
                                </div>
                                <button
                                    class="btn btn-ghost"
                                    style="height:28px;padding:0 10px;font-size:12px;"
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Tab, sound_enabled.get());
                                        on_enter_cockpit.run(ScreenId::Graph);
                                    }
                                >
                                    <span>"Open graph"</span>
                                    <LineIcon kind=IconKind::ArrowRight />
                                </button>
                            </div>

                            <div class="node-chip-grid">
                                {orbital_nodes.into_iter().map(|(id, label, act_opt, _risk_id)| {
                                    let id_str = id.to_string();
                                    let id_cmp = id_str.clone();
                                    let is_pressed = Signal::derive(move || active_node.get() == id_cmp);
                                    view! {
                                        <button
                                            class="node-chip"
                                            aria-pressed={move || is_pressed.get().to_string()}
                                            on:click=move |_| {
                                                play_sound(SoundEffect::Click, sound_enabled.get());
                                                set_active_node.set(id_str.clone());
                                            }
                                        >
                                            <span
                                                class="status-dot"
                                                style:background={move || {
                                                    match act_opt {
                                                        None => "var(--green)",
                                                        Some(aid) => {
                                                            if completed_action_ids.get().contains(&aid.to_string()) {
                                                                "var(--green)"
                                                            } else if id == "auth" || id == "billing" {
                                                                "var(--red)"
                                                            } else {
                                                                "var(--orange)"
                                                            }
                                                        }
                                                    }
                                                }}
                                            ></span>
                                            <span>{label}</span>
                                        </button>
                                    }
                                }).collect_view()}
                            </div>

                            <div style="margin-top:16px;padding-top:14px;border-top:0.5px solid var(--separator);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                                <span class="t-meta mono">
                                    {move || match active_node.get().as_str() {
                                        "auth" => if is_resolved("act-1") { "Auth · 24h TTL · Verified" } else { "Auth · AUTH-104 (168h vs 24h ceiling)" },
                                        "billing" => if is_resolved("act-2") { "Billing · 72h Postgres · Verified" } else { "Billing · PAY-209 (15m vs 72h SLA)" },
                                        "edge" => if is_resolved("act-3") { "API Edge · Depth 4 enforced" } else { "API Edge · CORE-312 unbounded batch" },
                                        "ledger" => "Ledger · Audit store healthy",
                                        "stripe" => if is_resolved("act-2") { "Stripe · Webhook idempotent" } else { "Stripe · Retry deduplication gap" },
                                        _ => if projected_score.get() >= 85 { "Release 2.8.0 · Gate open" } else { "Release 2.8.0 · Gate hold" },
                                    }}
                                </span>
                                <button
                                    class="btn btn-secondary"
                                    style="height:30px;padding:0 12px;font-size:12px;"
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Tab, sound_enabled.get());
                                        let target_risk = match active_node.get().as_str() {
                                            "auth" | "ledger" => "r1",
                                            "billing" | "stripe" => "r2",
                                            "edge" => "r3",
                                            _ => "r4",
                                        };
                                        on_select_risk.run(target_risk.to_string());
                                    }
                                >
                                    "Inspect blocker"
                                </button>
                            </div>
                        </div>

                        <button
                            class="spatial-card interactive-card"
                            style="text-align:left;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;"
                            on:click=move |_| {
                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                on_enter_cockpit.run(ScreenId::Decisions);
                            }
                        >
                            <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
                                <span class="t-headline">"ADR-014"</span>
                                <Show
                                    when=move || !is_resolved("act-1")
                                    fallback=|| view! { <span class="badge badge-green">"Pass"</span> }
                                >
                                    <span class="badge badge-red">"Drift"</span>
                                </Show>
                            </div>
                            <div style="margin-top:20px;">
                                <div class="t-stat tabular">{move || if is_resolved("act-1") { "24h" } else { "168h" }}</div>
                                <div class="t-meta" style="margin-top:4px;">"vs 24h ceiling"</div>
                            </div>
                        </button>

                        <button
                            class="spatial-card interactive-card"
                            style="text-align:left;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;"
                            on:click=move |_| {
                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                on_enter_cockpit.run(ScreenId::Actions);
                            }
                        >
                            <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
                                <span class="t-headline">"Pending fixes"</span>
                                <span class="badge badge-blue">{move || active_blocker_count.get()}</span>
                            </div>
                            <div style="margin-top:20px;">
                                <div class="t-stat tabular">{move || format!("{}%", projected_score.get())}</div>
                                <div class="t-meta" style="margin-top:4px;">"projected index"</div>
                            </div>
                        </button>
                    </section>

                    // Section 3: Exploded 5-Stage Pipeline Rail synced to 3D Z-layer focus
                    <section id="how-it-works" class="spatial-card scroll-reveal" style="margin-top:28px;scroll-margin-top:80px;">
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;gap:12px;flex-wrap:wrap;">
                            <h2 class="t-title-2">"How verification runs"</h2>
                            <span class="t-meta mono">"5-stage signal distillation"</span>
                        </div>

                        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
                            {pipeline.into_iter().enumerate().map(|(idx, (step, name, detail, _, _, _route))| {
                                let is_sel = move || active_step.get() == idx;
                                view! {
                                    <button
                                        class="step-card"
                                        data-active={move || is_sel().to_string()}
                                        on:mouseenter=move |_| set_active_step.set(idx)
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                            set_active_step.set(idx);
                                        }
                                    >
                                        <div style="display:flex;align-items:center;justify-content:space-between;">
                                            <span class="t-meta mono">{step}</span>
                                            <LineIcon kind=IconKind::ArrowRight />
                                        </div>
                                        <div style="font-size:14px;font-weight:500;color:var(--label);margin-top:6px;">{name}</div>
                                        <div class="t-meta" style="margin-top:2px;">{detail}</div>
                                    </button>
                                }
                            }).collect_view()}
                        </div>

                        {move || {
                            let (step, name, _, summary, metric, target_route) = pipeline[active_step.get()];
                            view! {
                                <div style="margin-top:14px;padding:14px 16px;border-radius:var(--r-md);background:var(--bg-grouped);border:0.5px solid var(--separator);display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;">
                                    <div style="min-width:0;flex:1;">
                                        <div style="display:flex;align-items:center;gap:8px;">
                                            <span class="t-meta mono" style="color:var(--accent-text);">{step}</span>
                                            <span class="t-headline">{name}</span>
                                            <span class="badge badge-neutral">{metric}</span>
                                        </div>
                                        <p class="t-sub" style="margin-top:6px;line-height:1.5;">{summary}</p>
                                    </div>
                                    <button
                                        class="btn btn-secondary"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            on_enter_cockpit.run(target_route);
                                        }
                                    >
                                        <span>"Open stage"</span>
                                        <LineIcon kind=IconKind::ArrowRight />
                                    </button>
                                </div>
                            }
                        }}
                    </section>

                    // Section 4: Connected Release Stack Matrix
                    <section class="scroll-reveal" style="margin-top:44px;">
                        <div class="section-bar">
                            <h2 class="t-title-2">"Connected release stack"</h2>
                            <span class="t-meta">"Read-only analysis · sandboxed patches"</span>
                        </div>

                        <div class="grid-4">
                            {integrations.into_iter().map(|(title, vendor, desc, sample, status, route)| {
                                let badge = match status {
                                    "Enforced" => "badge badge-blue",
                                    "Live" => "badge badge-green",
                                    _ => "badge badge-neutral",
                                };
                                view! {
                                    <button
                                        class="spatial-card interactive-card"
                                        style="text-align:left;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;gap:14px;"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            on_enter_cockpit.run(route);
                                        }
                                    >
                                        <div>
                                            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                                                <span class="t-headline">{title}</span>
                                                <span class=badge>{status}</span>
                                            </div>
                                            <div class="t-meta" style="margin-top:4px;">{vendor}</div>
                                            <p class="t-sub" style="margin-top:10px;line-height:1.5;">{desc}</p>
                                        </div>
                                        <div style="display:flex;align-items:center;justify-content:space-between;padding-top:10px;border-top:0.5px solid var(--separator);">
                                            <span class="t-meta mono">{sample}</span>
                                            <LineIcon kind=IconKind::ArrowRight />
                                        </div>
                                    </button>
                                }
                            }).collect_view()}
                        </div>
                    </section>

                    // Section 5: Live Blocker Register Preview
                    <section class="spatial-card scroll-reveal" style="margin-top:44px;">
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;gap:12px;flex-wrap:wrap;">
                            <div>
                                <h2 class="t-title-2">"Release 2.8.0 blocker register"</h2>
                                <p class="t-meta" style="margin-top:4px;">"Synced live with particle distillation, Cockpit actions, and MCP server"</p>
                            </div>
                            <button
                                class="btn btn-secondary"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Risks);
                                }
                            >
                                <span>"Open register"</span>
                                <LineIcon kind=IconKind::ArrowRight />
                            </button>
                        </div>

                        <div class="apple-list" style="background:var(--bg-grouped);">
                            <For
                                each=move || risks.get()
                                key=|r| r.id.clone()
                                children=move |risk| {
                                    let rid_view = StoredValue::new(risk.id.clone());
                                    let rid_trace = risk.id.clone();
                                    let aid = risk.action_id.clone();
                                    let act_id = risk.action_id.clone();
                                    let is_done = Signal::derive(move || completed_action_ids.get().contains(&aid));
                                    let linked_action = Signal::derive(move || {
                                        actions.get().into_iter().find(|a| a.id == act_id)
                                    });
                                    view! {
                                        <div class="apple-list-row" style="flex-wrap:wrap;">
                                            <div style="min-width:220px;flex:1;">
                                                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                                    <span class="t-meta mono" style="color:var(--accent-text);">{risk.ticket}</span>
                                                    <span style="font-size:13.5px;font-weight:500;">{risk.title}</span>
                                                </div>
                                                <div class="t-meta" style="margin-top:2px;">
                                                    {format!("{} · {} · Score {}", risk.service, risk.owner, risk.score)}
                                                </div>
                                            </div>

                                            <div style="display:flex;align-items:center;gap:8px;">
                                                <Show
                                                    when=move || !is_done.get()
                                                    fallback=|| view! { <span class="badge badge-green">"Resolved"</span> }
                                                >
                                                    <span class=risk.severity.badge_class()>{risk.severity.label()}</span>
                                                </Show>
                                                <button
                                                    class="btn btn-ghost"
                                                    style="height:30px;padding:0 10px;font-size:12px;"
                                                    on:click=move |_| {
                                                        play_sound(SoundEffect::Tab, sound_enabled.get());
                                                        on_trace_risk.run(rid_trace.clone());
                                                    }
                                                >
                                                    "Trace"
                                                </button>
                                                <Show
                                                    when=move || !is_done.get()
                                                    fallback=move || view! {
                                                        <button
                                                            class="btn btn-secondary"
                                                            style="height:30px;padding:0 10px;font-size:12px;"
                                                            on:click=move |_| {
                                                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                                                on_select_risk.run(rid_view.get_value());
                                                            }
                                                        >
                                                            "Inspect"
                                                        </button>
                                                    }
                                                >
                                                    <button
                                                        class="btn btn-primary"
                                                        style="height:30px;padding:0 12px;font-size:12px;"
                                                        on:click=move |_| {
                                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                                            if let Some(act) = linked_action.get() {
                                                                on_request_approve.run(act);
                                                            }
                                                        }
                                                    >
                                                        {format!("Fix (+{}%)", risk.impact_delta)}
                                                    </button>
                                                </Show>
                                            </div>
                                        </div>
                                    }
                                }
                            />
                        </div>
                    </section>

                    // Section 6: Architecture Specs & Gate Rules
                    <section class="grid-2 scroll-reveal" style="margin-top:44px;">
                        <div class="spatial-card">
                            <h2 class="t-title-2" style="margin-bottom:14px;">"Technical specifications"</h2>
                            <div class="apple-list" style="background:var(--bg-grouped);">
                                <div class="apple-list-row">
                                    <span class="t-meta">"Engine"</span>
                                    <span class="mono" style="font-size:12.5px;">"Rust · Leptos 0.7 CSR"</span>
                                </div>
                                <div class="apple-list-row">
                                    <span class="t-meta">"3D stage"</span>
                                    <span class="mono" style="font-size:12.5px;">"Three.js · GLSL Particle Field"</span>
                                </div>
                                <div class="apple-list-row">
                                    <span class="t-meta">"Target"</span>
                                    <span class="mono" style="font-size:12.5px;">"wasm32-unknown-unknown"</span>
                                </div>
                                <div class="apple-list-row">
                                    <span class="t-meta">"Audio"</span>
                                    <span class="mono" style="font-size:12.5px;">"Native Web Audio API"</span>
                                </div>
                                <div class="apple-list-row">
                                    <span class="t-meta">"Shortcuts"</span>
                                    <span class="mono" style="font-size:12.5px;">"⌘K Palette · 0–8 Views"</span>
                                </div>
                            </div>
                        </div>

                        <div class="spatial-card">
                            <h2 class="t-title-2" style="margin-bottom:14px;">"Release gate thresholds"</h2>
                            <div class="apple-list" style="background:var(--bg-grouped);">
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:13.5px;font-weight:500;">"85–100% · Pass"</div>
                                        <div class="t-meta">"Eligible for automated CAB sign-off"</div>
                                    </div>
                                    <span class="badge badge-green">"Ship"</span>
                                </div>
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:13.5px;font-weight:500;">"70–84% · Conditional"</div>
                                        <div class="t-meta">"Manual reviewer override required"</div>
                                    </div>
                                    <span class="badge badge-orange">"Review"</span>
                                </div>
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:13.5px;font-weight:500;">"0–69% · Hold"</div>
                                        <div class="t-meta">"Tier-0 policy or payment conflict open"</div>
                                    </div>
                                    <span class="badge badge-red">"Block"</span>
                                </div>
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:13.5px;font-weight:500;">"Audit retention"</div>
                                        <div class="t-meta">"Every patch logged with timestamp & target"</div>
                                    </div>
                                    <span class="badge badge-neutral">"Export"</span>
                                </div>
                            </div>
                        </div>
                    </section>

                    // Section 7: FAQ Accordion
                    <section class="scroll-reveal" style="margin-top:44px;">
                        <h2 class="t-title-2" style="margin-bottom:14px;">"Common questions"</h2>
                        <div class="apple-list" style="background:var(--glass-bg);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);">
                            <details class="faq-item">
                                <summary>
                                    <span>"How is the readiness score calculated?"</span>
                                    <span class="faq-chevron"><LineIcon kind=IconKind::ChevronRight /></span>
                                </summary>
                                <div class="faq-body">
                                    "Release 2.8.0 starts from a 61% baseline derived from open Tier-0 blockers. Each remediated or simulated item adds its exact risk delta: AUTH-104 (+14%), PAY-209 (+11%), CORE-312 (+7%), and QA-88 (+4%)."
                                </div>
                            </details>
                            <details class="faq-item">
                                <summary>
                                    <span>"Do switches mutate live repositories?"</span>
                                    <span class="faq-chevron"><LineIcon kind=IconKind::ChevronRight /></span>
                                </summary>
                                <div class="faq-body">
                                    "No. Toggle switches only update the particle distillation field and shared what-if simulation across Landing and Release gate. Executing a patch inside the approval modal logs a dry-run entry when Sandbox mode is enabled in Settings."
                                </div>
                            </details>
                            <details class="faq-item">
                                <summary>
                                    <span>"How does the 3D stage stay fast?"</span>
                                    <span class="faq-chevron"><LineIcon kind=IconKind::ChevronRight /></span>
                                </summary>
                                <div class="faq-body">
                                    "Three.js runs a single GPU GLSL particle draw call, self-hosted under strict CSP with automatic pause on hidden tabs. Leaving for the Cockpit disposes the WebGL renderer completely."
                                </div>
                            </details>
                            <details class="faq-item">
                                <summary>
                                    <span>"Which keyboard shortcuts are supported?"</span>
                                    <span class="faq-chevron"><LineIcon kind=IconKind::ChevronRight /></span>
                                </summary>
                                <div class="faq-body">
                                    "Press ⌘K (or Ctrl+K / /) anywhere to open the Command Palette. Press 0 for Landing, 1–8 to jump straight to Overview, Risks, Topology, Release gate, Trace, Decisions, Actions, or Settings, and Esc to close modals."
                                </div>
                            </details>
                        </div>
                    </section>

                    // Footer with working links to every section
                    <footer class="site-footer">
                        <div>
                            <div style="display:flex;align-items:center;gap:8px;">
                                <span class="brand-mark"><LineIcon kind=IconKind::Mark /></span>
                                <span style="font-size:14px;font-weight:600;">"SENTINEL"</span>
                            </div>
                            <div class="t-meta" style="margin-top:8px;">"Release 2.8.0 · Rust + Wasm + Three.js"</div>
                        </div>

                        <div class="footer-links">
                            {footer_links.into_iter().map(|(label, screen)| {
                                view! {
                                    <button
                                        class="btn btn-ghost"
                                        style="height:32px;padding:0 10px;font-size:12.5px;"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            on_enter_cockpit.run(screen);
                                        }
                                    >
                                        {label}
                                    </button>
                                }
                            }).collect_view()}
                            <button
                                class="btn btn-secondary"
                                style="height:32px;padding:0 10px;font-size:12.5px;"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Click, sound_enabled.get());
                                    on_open_cmd.run(());
                                }
                            >
                                "⌘K"
                            </button>
                        </div>
                    </footer>
                </main>
            </div>
        </div>
    }
}
