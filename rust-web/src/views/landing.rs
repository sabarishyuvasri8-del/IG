use leptos::prelude::*;

use crate::audio::{play_sound, SoundEffect};
use crate::components::{EmptyState, ReadinessGauge};
use crate::data::{ArchDecision, GraphNode, RecommendedAction, RiskItem, ScreenId};
use crate::icons::{IconKind, LineIcon};
use crate::mcp::McpStatus;
use crate::scene::{dispose_scene, mount_scene, update_scene};

#[component]
pub fn LandingPage(
    release_name: ReadSignal<String>,
    risks: ReadSignal<Vec<RiskItem>>,
    nodes: ReadSignal<Vec<GraphNode>>,
    decisions: ReadSignal<Vec<ArchDecision>>,
    actions: ReadSignal<Vec<RecommendedAction>>,
    mcp_status: ReadSignal<McpStatus>,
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
    on_toggle_sound: Callback<()>,
    is_light: Signal<bool>,
    on_toggle_theme: Callback<()>,
    on_reset: Callback<()>,
) -> impl IntoView {
    let init_nodes = nodes.get_untracked();
    let init_node = init_nodes
        .get(1)
        .or_else(|| init_nodes.first())
        .map(|n| n.id.clone())
        .unwrap_or_default();
    let (active_node, set_active_node) = signal(init_node);
    let (active_step, set_active_step) = signal(0usize);

    // Mount the Three.js particle distillation field once; dispose cleanly when entering Cockpit
    let mounted_once = StoredValue::new(false);
    Effect::new(move |_| {
        let score = projected_score.get();
        let mut resolved = completed_action_ids.get();
        let sim = what_if_ids.get();
        // Dynamically mirror simulated risks onto the GLSL particle field
        for r in risks.get() {
            if sim.contains(&r.id) && !resolved.contains(&r.action_id) {
                resolved.push(r.action_id);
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

    // Guard active_node when MCP snapshot replaces the graph nodes
    Effect::new(move |_| {
        let all = nodes.get();
        let cur = active_node.get_untracked();
        if !all.is_empty() && !all.iter().any(|n| n.id == cur) {
            set_active_node.set(all[0].id.clone());
        }
    });

    on_cleanup(move || {
        dispose_scene();
    });

    let active_blocker_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        risks
            .get()
            .iter()
            .filter(|r| !done.contains(&r.action_id))
            .count()
    });

    let adr_drift_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        risks
            .get()
            .iter()
            .filter(|r| r.adr_id.is_some() && !done.contains(&r.action_id))
            .count()
    });

    let is_mcp_connected = Signal::derive(move || matches!(mcp_status.get(), McpStatus::Connected { .. }));

    let toggle_sim = move |risk_id: String| {
        play_sound(SoundEffect::Toggle, sound_enabled.get());
        set_what_if_ids.update(|list| {
            if let Some(pos) = list.iter().position(|x| x == &risk_id) {
                list.remove(pos);
            } else {
                list.push(risk_id);
            }
        });
    };

    let pipeline = [
        (
            "01",
            "Ingest",
            "PRs · Jira · ADRs",
            "Pulls config diffs, Jira blocker chains, ADR policy ceilings, and canary traces into a typed in-memory graph.",
            "18 ms parse",
            ScreenId::Overview,
        ),
        (
            "02",
            "Correlate",
            "Active release blockers",
            "Joins pull requests against active policies to surface exact conflicts with owners and severity scoring.",
            "Live scoring",
            ScreenId::Risks,
        ),
        (
            "03",
            "Map",
            "Blast radius graph",
            "Traces upstream ingress and downstream external payment edges to show which Tier-0 services are gated.",
            "Tier-0 paths",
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
            "JSON export",
            ScreenId::Actions,
        ),
    ];

    let integrations = [
        ("Source control", "GitHub · Bitbucket", "Diffs TOML, YAML, and GraphQL schema files on every PR.", "Config diffs", "Synced", ScreenId::Risks),
        ("Issue tracker", "Jira", "Maps blocker dependencies, component owners, and release tags.", "Live JQL", "Live", ScreenId::Risks),
        ("Decision records", "Confluence ADRs", "Compares ratified TTL, retry, and budget policies against code.", "Policy guard", "Enforced", ScreenId::Decisions),
        ("Runtime probes", "Datadog · CI", "Tracks p99 subgraph latency, error rates, and canary headers.", "Canary matrix", "Healthy", ScreenId::Graph),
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

    let spotlight_adr = Signal::derive(move || decisions.get().into_iter().next());

    view! {
        <div class="landing-3d-shell">
            // Full-bleed GLSL Particle Distillation Stage (zero solid 3D model)
            <div class="sentinel-canvas-wrap" aria-hidden="true">
                <canvas id="sentinel-3d-canvas"></canvas>
            </div>
            <div class="sentinel-canvas-scrim" aria-hidden="true"></div>
            <div class="scroll-progress" aria-hidden="true"></div>

            <div class="landing-foreground">
                // Optical Liquid Glass refraction filter (desktop fine-pointer)
                <svg width="0" height="0" style="position:absolute;pointer-events:none;" aria-hidden="true">
                    <defs>
                        <filter id="sentinel-liquid-refract" x="-8%" y="-20%" width="116%" height="140%" color-interpolation-filters="sRGB">
                            <feTurbulence type="fractalNoise" baseFrequency="0.014 0.038" numOctaves="2" seed="7" result="noise" />
                            <feGaussianBlur in="noise" stdDeviation="1.4" result="smoothNoise" />
                            <feDisplacementMap in="SourceGraphic" in2="smoothNoise" scale="11" xChannelSelector="R" yChannelSelector="G" />
                        </filter>
                    </defs>
                </svg>

                // Pure Haze-Free Liquid Glass Floating Navbar (fixed, zero version badge, zero Demo pill)
                <header style="position:fixed;top:12px;left:0;right:0;z-index:50;padding:0 16px;pointer-events:none;">
                    <div class="liquid-glass-nav">
                        <button
                            type="button"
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
                            <span class="brand-label" style="font-size:15px;font-weight:600;letter-spacing:-0.01em;">"SENTINEL"</span>
                        </button>

                        <div class="apple-segmented nav-seg" role="group" aria-label="Surface mode">
                            <button
                                type="button"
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
                                type="button"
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
                                type="button"
                                class="icon-btn"
                                title="Toggle white/dark theme"
                                aria-label="Toggle theme"
                                on:click=move |_| on_toggle_theme.run(())
                            >
                                <Show
                                    when=move || is_light.get()
                                    fallback=|| view! { <LineIcon kind=IconKind::Sun /> }
                                >
                                    <LineIcon kind=IconKind::Moon />
                                </Show>
                            </button>
                            <button
                                type="button"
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
                                type="button"
                                class="icon-btn nav-hide-sm"
                                title="Toggle audio"
                                aria-label="Toggle audio"
                                on:click=move |_| on_toggle_sound.run(())
                            >
                                <Show
                                    when=move || sound_enabled.get()
                                    fallback=|| view! { <LineIcon kind=IconKind::VolumeOff /> }
                                >
                                    <LineIcon kind=IconKind::VolumeOn />
                                </Show>
                            </button>
                            <button
                                type="button"
                                class="btn btn-primary nav-cta"
                                style="border-radius:var(--r-pill);padding:0 16px;"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Success, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Overview);
                                }
                            >
                                <span>"See demo"</span>
                                <LineIcon kind=IconKind::ArrowRight />
                            </button>
                        </div>
                    </div>
                </header>

                <main id="main-content" tabindex="-1" style="max-width:1120px;margin:0 auto;padding:0 24px 64px;">
                    // Section 1: Centered Monumental Brand Hero
                    <section class="hero-centered">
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
                            "Release certainty — distilled from PRs, ADR ceilings, Jira blockers, and canary traces into one deterministic gate."
                        </p>

                        <div class="hero-actions anim-enter anim-delay-3">
                            <button
                                type="button"
                                class="btn btn-primary btn-pill"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Success, sound_enabled.get());
                                    on_open_mcp.run(());
                                }
                            >
                                <span>
                                    {move || if is_mcp_connected.get() { "Manage MCP" } else { "Open MCP server" }}
                                </span>
                                <LineIcon kind=IconKind::ArrowRight />
                            </button>
                            <button
                                type="button"
                                class="btn btn-secondary btn-pill"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Overview);
                                }
                            >
                                {move || if is_mcp_connected.get() { "Open cockpit" } else { "See how it works" }}
                            </button>
                        </div>

                        <div class="hero-stats anim-enter anim-delay-4">
                            <div>
                                <div class="t-stat tabular">{move || active_blocker_count.get()}</div>
                                <div class="t-meta" style="margin-top:4px;">"Blockers"</div>
                            </div>
                            <div>
                                <div class="t-stat tabular">{move || nodes.get().len()}</div>
                                <div class="t-meta" style="margin-top:4px;">"Graph nodes"</div>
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

                        // Interactive Release Gate Glass Card synced live into the GLSL Particle Field
                        <div id="gate" class="hero-gate-card anim-enter anim-delay-4">
                            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
                                <span class="t-headline">
                                    {move || format!("Release {} · Live gate", release_name.get())}
                                </span>
                                <div style="display:flex;align-items:center;gap:8px;">
                                    <Show
                                        when=move || !what_if_ids.get().is_empty() || !completed_action_ids.get().is_empty()
                                        fallback=|| ()
                                    >
                                        <button
                                            type="button"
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
                                    <Show
                                        when={move || !risks.get().is_empty()}
                                        fallback=|| view! {
                                            <EmptyState
                                                title="No open blockers"
                                                description="All tracked checks are passing the release threshold."
                                            />
                                        }
                                    >
                                        <For
                                            each={move || risks.get().into_iter().take(3).collect::<Vec<_>>()}
                                            key=|r| format!("{}|{}|{}|{}|{}|{}", r.id, r.ticket, r.title, r.service, r.impact_delta, r.score)
                                            children=move |risk| {
                                                let rid = risk.id.clone();
                                                let aid = risk.action_id.clone();
                                                let rid_toggle = rid.clone();
                                                let rid_aria = rid.clone();
                                                let aid_aria = aid.clone();
                                                let label_text = risk.title.clone();
                                                let meta_text = format!("{} · +{}%", risk.ticket, risk.impact_delta);
                                                view! {
                                                    <div class="apple-list-row" style="padding:10px 12px;gap:12px;">
                                                        <div style="min-width:0;flex:1;">
                                                            <div style="font-size:13px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{label_text.clone()}</div>
                                                            <div class="t-meta mono">{meta_text}</div>
                                                        </div>
                                                        <Show
                                                            when=move || !completed_action_ids.get().contains(&aid)
                                                            fallback=|| view! { <span class="badge badge-green">"Done"</span> }
                                                        >
                                                            <button
                                                                type="button"
                                                                class="apple-switch"
                                                                role="switch"
                                                                aria-checked={
                                                                    let aid_c = aid_aria.clone();
                                                                    let rid_c = rid_aria.clone();
                                                                    move || {
                                                                        let active = completed_action_ids.get().contains(&aid_c)
                                                                            || what_if_ids.get().contains(&rid_c);
                                                                        active.to_string()
                                                                    }
                                                                }
                                                                aria-label=label_text.clone()
                                                                on:click={
                                                                    let rid_c = rid_toggle.clone();
                                                                    move |_| toggle_sim(rid_c.clone())
                                                                }
                                                            ></button>
                                                        </Show>
                                                    </div>
                                                }
                                            }
                                        />
                                    </Show>
                                </div>
                            </div>
                        </div>
                    </section>

                    // Section 2: Dynamic Orbital Blast Radius Inspector (NO dots on node chips)
                    <section class="grid-asymmetric scroll-reveal landing-section">
                        <div class="spatial-card">
                            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;gap:12px;flex-wrap:wrap;">
                                <div>
                                    <h2 class="t-title-2">"Orbital blast radius"</h2>
                                    <p class="t-meta" style="margin-top:4px;">"Select a node to focus the particle field and linked blocker"</p>
                                </div>
                                <button
                                    type="button"
                                    class="btn btn-ghost btn-xs"
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Tab, sound_enabled.get());
                                        on_enter_cockpit.run(ScreenId::Graph);
                                    }
                                >
                                    <span>"Open graph"</span>
                                    <LineIcon kind=IconKind::ArrowRight />
                                </button>
                            </div>

                            <div class="node-chip-grid" role="group" aria-label="Topology nodes">
                                <For
                                    each=move || nodes.get()
                                    key=|n| format!("{}|{}|{}", n.id, n.label, n.health)
                                    children=move |node| {
                                        let id_str = node.id.clone();
                                        let id_cmp = id_str.clone();
                                        let is_pressed = Signal::derive(move || active_node.get() == id_cmp);
                                        view! {
                                            <button
                                                type="button"
                                                class="node-chip"
                                                aria-pressed={move || is_pressed.get().to_string()}
                                                on:click=move |_| {
                                                    play_sound(SoundEffect::Click, sound_enabled.get());
                                                    set_active_node.set(id_str.clone());
                                                }
                                            >
                                                <span>{node.label}</span>
                                            </button>
                                        }
                                    }
                                />
                            </div>

                            <div style="margin-top:16px;padding-top:14px;border-top:0.5px solid var(--separator);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                                <span class="t-meta mono" style="min-width:0;overflow:hidden;text-overflow:ellipsis;">
                                    {move || {
                                        let cur = active_node.get();
                                        let done = completed_action_ids.get();
                                        let all_nodes = nodes.get();
                                        let Some(node) = all_nodes.iter().find(|n| n.id == cur).or_else(|| all_nodes.first()) else {
                                            return "No topology nodes loaded".to_string();
                                        };
                                        if let Some(ref aid) = node.action_id {
                                            if done.contains(aid) {
                                                return format!("{} · Verified · Healthy", node.label);
                                            }
                                        }
                                        if let Some(ref rid) = node.risk_id {
                                            if let Some(risk) = risks.get().into_iter().find(|r| &r.id == rid) {
                                                return format!("{} · {} ({})", node.label, risk.ticket, risk.title);
                                            }
                                        }
                                        format!("{} · {} · {}", node.label, node.kind, node.health)
                                    }}
                                </span>
                                <button
                                    type="button"
                                    class="btn btn-secondary btn-sm"
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Tab, sound_enabled.get());
                                        let cur = active_node.get_untracked();
                                        let target = nodes
                                            .get_untracked()
                                            .into_iter()
                                            .find(|n| n.id == cur)
                                            .and_then(|n| n.risk_id);
                                        if let Some(rid) = target {
                                            on_select_risk.run(rid);
                                        } else {
                                            on_enter_cockpit.run(ScreenId::Graph);
                                        }
                                    }
                                >
                                    "Inspect node"
                                </button>
                            </div>
                        </div>

                        <button
                            type="button"
                            class="spatial-card interactive-card"
                            style="display:flex;flex-direction:column;justify-content:space-between;"
                            on:click=move |_| {
                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                on_enter_cockpit.run(ScreenId::Decisions);
                            }
                        >
                            {move || match spotlight_adr.get() {
                                Some(adr) => {
                                    let resolved = completed_action_ids.get().contains(&adr.action_id);
                                    view! {
                                        <div style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:8px;">
                                            <span class="t-headline">{adr.id}</span>
                                            {if resolved {
                                                view! { <span class="badge badge-green">"Pass"</span> }.into_any()
                                            } else {
                                                view! { <span class="badge badge-red">{adr.status}</span> }.into_any()
                                            }}
                                        </div>
                                        <div style="margin-top:20px;">
                                            <div style="font-size:15px;font-weight:600;line-height:1.25;">{adr.title}</div>
                                            <div class="t-meta mono" style="margin-top:6px;">
                                                {if resolved { adr.decision_text } else { adr.runtime_text }}
                                            </div>
                                        </div>
                                    }.into_any()
                                }
                                None => view! {
                                    <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
                                        <span class="t-headline">"ADR policies"</span>
                                        <span class="badge badge-green">"Clear"</span>
                                    </div>
                                    <div style="margin-top:20px;">
                                        <div class="t-stat tabular">"0"</div>
                                        <div class="t-meta" style="margin-top:4px;">"active conflicts"</div>
                                    </div>
                                }.into_any(),
                            }}
                        </button>

                        <button
                            type="button"
                            class="spatial-card interactive-card"
                            style="display:flex;flex-direction:column;justify-content:space-between;"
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
                    <section id="how-it-works" class="spatial-card scroll-reveal landing-section" style="scroll-margin-top:80px;">
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;gap:12px;flex-wrap:wrap;">
                            <h2 class="t-title-2">"How verification runs"</h2>
                            <span class="t-meta mono">"5-stage signal distillation"</span>
                        </div>

                        <div class="pipeline-grid" role="group" aria-label="Verification stages">
                            {pipeline.into_iter().enumerate().map(|(idx, (step, name, detail, _, _, _route))| {
                                let is_sel = move || active_step.get() == idx;
                                view! {
                                    <button
                                        type="button"
                                        class="step-card"
                                        data-active={move || is_sel().to_string()}
                                        aria-pressed={move || is_sel().to_string()}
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
                                <div class="inner-card" style="margin-top:14px;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;">
                                    <div style="min-width:0;flex:1;">
                                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                            <span class="t-meta mono" style="color:var(--accent-text);">{step}</span>
                                            <span class="t-headline">{name}</span>
                                            <span class="badge badge-neutral">{metric}</span>
                                        </div>
                                        <p class="t-sub" style="margin-top:6px;line-height:1.5;">{summary}</p>
                                    </div>
                                    <button
                                        type="button"
                                        class="btn btn-secondary btn-sm"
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

                    // Section 4: Connected Release Stack (unboxed editorial section bar)
                    <section class="scroll-reveal landing-section">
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
                                        type="button"
                                        class="spatial-card interactive-card"
                                        style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;"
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
                    <section class="spatial-card scroll-reveal landing-section">
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;gap:12px;flex-wrap:wrap;">
                            <div>
                                <h2 class="t-title-2">{move || format!("Release {} blocker register", release_name.get())}</h2>
                                <p class="t-meta" style="margin-top:4px;">"Synced live with particle distillation, Cockpit actions, and MCP server"</p>
                            </div>
                            <button
                                type="button"
                                class="btn btn-secondary btn-sm"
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
                            <Show
                                when={move || !risks.get().is_empty()}
                                fallback=|| view! {
                                    <EmptyState
                                        title="Zero blockers reported"
                                        description="Connect a live MCP server or switch back to the demo benchmark to inspect release risks."
                                    />
                                }
                            >
                                <For
                                    each=move || risks.get()
                                    key=|r| format!("{}|{}|{}|{}|{}|{}|{}", r.id, r.ticket, r.title, r.service, r.owner, r.score, r.impact_delta)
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
                                                        type="button"
                                                        class="btn btn-ghost btn-sm"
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
                                                                type="button"
                                                                class="btn btn-secondary btn-sm"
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
                                                            type="button"
                                                            class="btn btn-primary btn-sm"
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
                            </Show>
                        </div>
                    </section>

                    // Section 6: Architecture Specs & Gate Rules
                    <section class="grid-2 scroll-reveal landing-section">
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

                    // Section 7: FAQ Accordion (crisp list surface, zero inline blur)
                    <section class="scroll-reveal landing-section">
                        <h2 class="t-title-2" style="margin-bottom:14px;">"Common questions"</h2>
                        <div class="apple-list">
                            <details class="faq-item">
                                <summary>
                                    <span>"How is the readiness score calculated?"</span>
                                    <span class="faq-chevron"><LineIcon kind=IconKind::ChevronRight /></span>
                                </summary>
                                <div class="faq-body">
                                    "Each release starts from a baseline derived from open Tier-0 blockers (61% in the demo benchmark). Each remediated or simulated item adds its exact risk delta until the score clears the 85% gate."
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
                                    <span>"How does the particle stage stay fast?"</span>
                                    <span class="faq-chevron"><LineIcon kind=IconKind::ChevronRight /></span>
                                </summary>
                                <div class="faq-body">
                                    "Three.js runs a single GPU GLSL particle draw call, lazy-loaded strictly on Landing under strict CSP with automatic pause on hidden tabs. Entering the Cockpit disposes the WebGL renderer completely."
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
                </main>

                // Footer landmark sits outside <main>
                <footer class="site-footer">
                    <div>
                        <div style="display:flex;align-items:center;gap:8px;">
                            <span class="brand-mark"><LineIcon kind=IconKind::Mark /></span>
                            <span style="font-size:14px;font-weight:600;">"SENTINEL"</span>
                        </div>
                        <div class="t-meta" style="margin-top:8px;">
                            {move || format!("Release {} · Rust + Wasm + Three.js", release_name.get())}
                        </div>
                    </div>

                    <div class="footer-links">
                        {footer_links.into_iter().map(|(label, screen)| {
                            view! {
                                <button
                                    type="button"
                                    class="btn btn-ghost btn-sm"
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
                            type="button"
                            class="btn btn-secondary btn-sm"
                            on:click=move |_| {
                                play_sound(SoundEffect::Click, sound_enabled.get());
                                on_open_cmd.run(());
                            }
                        >
                            "⌘K"
                        </button>
                    </div>
                </footer>
            </div>
        </div>
    }
}
