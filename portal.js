(() => {
    "use strict";
    const API = "http://127.0.0.1:8000", page = document.body.dataset.page;
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const fmtDate = v => v ? new Date(v).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
    const num = v => v === null || v === undefined || v === "" ? "—" : Number(v).toLocaleString("en-IN", { maximumFractionDigits: 6 });
    const nav = [["dashboard", "Dashboard", '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>'], ["map", "Map", '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15m6-12v15"/></svg>'], ["trends", "Trends", '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 17 9 11l4 4 8-9"/><path d="M15 6h6v6"/></svg>'], ["districts", "Districts", '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 7 12 3l9 4-9 4z"/><path d="m3 12 9 4 9-4M3 17l9 4 9-4"/></svg>'], ["upload", "Upload", '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 16v4h16v-4"/></svg>'], ["samples", "Samples", '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 3h6m-5 0v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M8 15h8"/></svg>'], ["alerts", "Alerts", '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>'], ["audits", "Audit", '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 3h8l4 4v14H4V3z"/><path d="M8 11h8M8 15h8M8 7h4"/></svg>'], ["reports", "Reports", '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 3h10l4 4v14H5z"/><path d="M15 3v5h5M8 12h8M8 16h8"/></svg>']];
    const brand = `<span class="brand-wordmark">AQUA <b>INSIGHT</b></span>`;
    async function api(path, options = {}) { let r; try { r = await fetch(API + path, options); const status = document.getElementById("backendStatus"); if (status) { status.textContent = "API reachable"; status.parentElement.classList.remove("is-offline"); status.parentElement.classList.add("is-online"); } } catch (error) { const status = document.getElementById("backendStatus"); if (status) { status.textContent = "API unavailable"; status.parentElement.classList.remove("is-online"); status.parentElement.classList.add("is-offline"); } throw error; } let data; try { data = await r.json() } catch { data = { detail: "Unexpected server response" } } if (!r.ok) throw new Error(data.detail || `Request failed (${r.status})`); return data }
    function shell(content) {
        $("#portal-root").innerHTML = `<div class="portal-layout">
            <aside class="sidebar" id="sidebar">
                <a class="brand" href="../index.html" aria-label="Aqua Insight home">${brand}</a>
                <div class="nav-label">MONITORING WORKSPACE</div>
                <nav class="side-nav" aria-label="Government portal navigation">${nav.map(([k, l, i]) => `<a class="${page === k ? "active" : ""}" ${page === k ? 'aria-current="page"' : ""} href="${k}.html"><span class="nav-icon">${i}</span><span>${l}</span></a>`).join("")}</nav>
                
            </aside>
            <main class="main-area">
                <header class="portal-header">
                    <button class="mobile-menu" id="menuBtn" aria-label="Toggle navigation" aria-expanded="false">☰</button>
                    <span class="crumb">AQUA INSIGHT <span aria-hidden="true">/</span> GOVERNMENT PORTAL</span>
                    <div class="right"><div class="official-profile" style="display:flex;flex-direction:column;align-items:flex-end;gap:3px;text-align:right"><b style="font-size:11px;letter-spacing:.09em;color:#174b50">DISTRICT COLLECTORATE OFFICER</b><span style="font-size:11px;color:#71858a">Government of Telangana · Water Resources</span></div></div>
                </header>
                <div class="page-wrap">
                    <div class="page-content">${content}</div>
                    <footer class="portal-footer">
                        <div class="portal-footer-main">
                            <div><a class="brand" href="../index.html">${brand}</a><p>Review water-quality samples, examine plant-level conditions and follow up on model-flagged records.</p></div>
                            <div><b>Workspace</b><a href="dashboard.html">Dashboard</a><a href="map.html">Plant map</a><a href="districts.html">Districts</a></div>
                            <div><b>Analysis</b><a href="trends.html">Trends</a><a href="samples.html">Samples</a><a href="reports.html">Reports</a></div>
                            <div><b>Operations</b><a href="upload.html">CSV upload</a><a href="alerts.html">Alerts</a><a href="audits.html">Audit trail</a></div>
                        </div>
                        <div class="portal-footer-bottom"><span>© 2026 Aqua Insight</span><span>Predictions support review; they do not replace verified laboratory testing.</span></div>
                    </footer>
                </div>
            </main>
        </div>`;
        const menuButton = $("#menuBtn");
        menuButton.onclick = () => {
            const opened = $("#sidebar").classList.toggle("open");
            menuButton.setAttribute("aria-expanded", String(opened));
        };
    }
    function heading(k, t, d, a = "") { return `<div class="page-heading"><div><div class="eyebrow">${k}</div><h1>${t}</h1><p>${d}</p></div>${a}</div>` }
    function stat(l, v, s, i) { return `<article class="stat-card"><div class="stat-icon">${i}</div><div class="stat-label">${l}</div><div class="stat-value">${v}</div><div class="stat-sub">${s}</div></article>` }
    function panel(title, sub, body) { return `<section class="panel"><div class="panel-head"><div><h2>${title}</h2><p class="panel-sub">${sub}</p></div></div>${body}</section>` }
    function notice(msg, kind = "") { return `<div class="notice ${kind}">${msg}</div>` }
    function table(headers, rows) { return `<div class="table-wrap"><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows || ""}</tbody></table></div>` }
    function chart(records) { if (!records.length) return notice("No saved WQI assessments are available yet."); const w = 720, h = 260, p = 42, vals = records.map(x => Number(x.wqi_score)), lo = Math.min(0, ...vals), hi = Math.max(100, ...vals), x = i => p + i * (w - 2 * p) / Math.max(1, records.length - 1), y = v => h - p - (v - lo) * (h - 2 * p) / (hi - lo || 1), pts = records.map((r, i) => `${x(i)},${y(Number(r.wqi_score))}`).join(" "); return `<div class="chart-wrap"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Saved WQI scores"><g stroke="#e6eeee">${[0, 1, 2, 3, 4].map(i => `<line x1="${p}" x2="${w - p}" y1="${p + i * (h - 2 * p) / 4}" y2="${p + i * (h - 2 * p) / 4}"/>`).join("")}</g><polyline points="${pts}" fill="none" stroke="#168f91" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${records.map((r, i) => `<circle cx="${x(i)}" cy="${y(Number(r.wqi_score))}" r="5" fill="#fff" stroke="#168f91" stroke-width="3"><title>${esc(r.sample_code)} · ${num(r.wqi_score)}</title></circle>`).join("")}${[0, 1, 2, 3, 4].map(i => `<text x="${p - 9}" y="${p + i * (h - 2 * p) / 4 + 4}" text-anchor="end" font-size="11" fill="#718791">${num(hi - i * (hi - lo) / 4)}</text>`).join("")}${records.map((r, i) => `<text x="${x(i)}" y="${h - 12}" text-anchor="middle" font-size="10" fill="#718791">${esc(String(r.sample_date || "").slice(5))}</text>`).join("")}</svg></div>` }
    async function dashboard() { shell(heading("OVERVIEW", "Water intelligence overview", "A consolidated view of monitoring activity across Telangana.") + `<div id="pageStatus">${notice("Loading live dashboard data…")}</div><div class="stats-grid" id="dashStats"></div><div class="dashboard-live-details" id="dashDetails"></div><div class="content-grid">${panel("Water quality trend", "Saved WQI assessment scores", `<div id="dashChart">Loading…</div>`)}${panel("Recent samples", "Latest records saved from laboratory submissions", `<div id="dashRecent">Loading…</div>`)}</div>`); try { const [s, t, sm] = await Promise.all([api("/dashboard/summary"), api("/dashboard/wqi-trend?limit=100"), api("/samples/recent?limit=6")]); $("#dashStats").innerHTML = stat("Districts in scope", num(s.total_districts), "Telangana district directory", "▤") + stat("Water plants", num(s.total_plants), "Registered plants", "⌖") + stat("Samples processed", num(s.total_samples), "Saved records", "⚗") + stat("Open alerts", num(s.open_alerts), "Awaiting action", "!"); $("#dashDetails").innerHTML = `<span>Assessed: <b>${num(s.assessed_samples)}</b></span><span>Safe: <b>${num(s.safe_samples)}</b></span><span>Unsafe: <b>${num(s.unsafe_samples)}</b></span><span>Monitored districts: <b>${num(s.monitored_districts)}</b></span>`; $("#dashChart").innerHTML = chart(t.records || []); $("#dashRecent").innerHTML = table(["Sample", "Plant", "District", "Date", "WQI", "Safety"], (sm.samples || []).map(x => `<tr><td>${esc(x.source_sample_code)}</td><td>${esc(x.plant_name)}</td><td>${esc(x.district_name)}</td><td>${fmtDate(x.sample_date)}</td><td>${num(x.wqi_score)}</td><td>${esc(x.safety_status || "Not assessed")}</td></tr>`).join("")); $("#pageStatus").innerHTML = "" } catch (e) { $("#pageStatus").innerHTML = notice(esc(e.message), "warn") } }

    async function districts() {
        shell(
            heading(
                "TELANGANA DIRECTORY",
                "District profiles",
                "District-level plant coverage and saved sample outcomes."
            ) +
            `<div class="filter-row">
                <input class="filter-input" id="districtSearch" placeholder="Search district…">
            </div>
            <div id="districtStatus">Loading district records…</div>
            <div class="district-grid" id="districtGrid"></div>
            <div id="districtWorkspace"></div>`
        );

        try {
            const d = await api("/districts");

            const draw = () => {
                const query = $("#districtSearch").value.toLowerCase();

                $("#districtGrid").innerHTML = (d.districts || [])
                    .filter(x => x.district_name.toLowerCase().includes(query))
                    .map(x => `
                        <article class="district-card panel">
                            <div class="panel-head">
                                <h3>${esc(x.district_name)}</h3>
                                <span class="tag">${num(x.plant_count)} ${Number(x.plant_count) === 1 ? "plant" : "plants"}</span>
                            </div>

                            <div class="district-mini-metrics">
                                <span><b>${num(x.sample_count)}</b><small>Samples</small></span>
                                <span><b>${num(x.safe_samples)}</b><small>Safe</small></span>
                                <span><b>${num(x.unsafe_samples)}</b><small>Unsafe</small></span>
                            </div>

                            <p class="panel-sub">
                                Assessed ${num(x.assessed_samples)}
                                · Average WQI ${num(x.average_wqi)}
                            </p>

                            <button class="button-small button-teal"
                                data-district="${x.district_id}"
                                data-name="${esc(x.district_name)}">
                                Open District Workspace →
                            </button>
                        </article>
                    `).join("") || notice("No matching districts.");

                $$("[data-district]").forEach(button => {
                    button.onclick = () => openDistrictWorkspace(
                        button.dataset.district,
                        button.dataset.name
                    );
                });
            };

            $("#districtStatus").innerHTML =
                notice(`${d.total} districts retrieved from the connected database.`);

            draw();
            $("#districtSearch").addEventListener("input", draw);

        } catch (e) {
            $("#districtStatus").innerHTML = notice(esc(e.message), "warn");
        }
    }

    async function openDistrictWorkspace(districtId, districtName) {
        const target = $("#districtWorkspace");
        if (!target) return;

        target.innerHTML = notice(
            `Loading ${esc(districtName)} district workspace…`
        );

        target.scrollIntoView({ behavior: "smooth", block: "start" });

        try {
            const [plantData, sampleData] = await Promise.all([
                api("/plants"),
                api(`/samples?district=${encodeURIComponent(districtName)}&limit=500`)
            ]);

            const plants = (plantData.plants || []).filter(
                p => String(p.district_id) === String(districtId)
            );

            // Keep the latest analysis result for each sample.
            const sampleMap = new Map();

            (sampleData.samples || []).forEach(row => {
                const key = String(row.sample_id);
                const previous = sampleMap.get(key);

                if (!previous || Number(row.result_id || 0) > Number(previous.result_id || 0)) {
                    sampleMap.set(key, row);
                }
            });

            const samples = [...sampleMap.values()];

            const safeCount = samples.filter(x => x.safety_status === "Safe").length;
            const unsafeCount = samples.filter(x => x.safety_status === "Unsafe").length;

            const assessed = samples.filter(
                x => x.wqi_score != null || x.safety_status
            ).length;

            const wqiValues = samples
                .filter(x => x.wqi_score != null)
                .map(x => Number(x.wqi_score))
                .filter(Number.isFinite);

            const averageWqi = wqiValues.length
                ? wqiValues.reduce((a, b) => a + b, 0) / wqiValues.length
                : null;

            const totalCapacity = plants.reduce(
                (sum, p) => sum + (Number(p.capacity_mld) || 0), 0
            );

            const safetyTotal = safeCount + unsafeCount;

            const safetyRate = safetyTotal
                ? `${(safeCount * 100 / safetyTotal).toFixed(1)}%`
                : "—";

            const plantRows = plants.map(plant => {
                const plantSamples = samples.filter(
                    x => String(x.plant_id) === String(plant.plant_id)
                );

                const plantSafe = plantSamples.filter(
                    x => x.safety_status === "Safe"
                ).length;

                const plantUnsafe = plantSamples.filter(
                    x => x.safety_status === "Unsafe"
                ).length;

                return `
                <tr>
                    <td>
                        <b>${esc(plant.plant_name)}</b>
                        <small style="display:block">${esc(plant.plant_code)}</small>
                    </td>
                    <td>${esc(plant.plant_type || "—")}</td>
                    <td>${num(plant.capacity_mld)} MLD</td>
                    <td>${num(plantSamples.length)}</td>
                    <td>${num(plantSafe)}</td>
                    <td>${num(plantUnsafe)}</td>
                    <td>${esc(plant.location || "—")}</td>
                </tr>
            `;
            }).join("");

            const recentRows = samples
                .slice()
                .sort((a, b) =>
                    new Date(b.sample_date) - new Date(a.sample_date) ||
                    Number(b.sample_id) - Number(a.sample_id)
                )
                .slice(0, 10)
                .map(sample => `
                <tr>
                    <td><b>${esc(sample.source_sample_code)}</b></td>
                    <td>${esc(sample.plant_name || "—")}</td>
                    <td>${fmtDate(sample.sample_date)}</td>
                    <td>${esc(sample.assessment_type || "—")}</td>
                    <td>${num(sample.wqi_score)}</td>
                    <td>${esc(sample.safety_status || "Not assessed")}</td>
                </tr>
            `).join("");

            target.innerHTML = `
            <section class="panel" style="margin-top:24px"
                     id="district-workspace-view">

                <div class="panel-head">
                    <div>
                        <div class="eyebrow">DISTRICT MONITORING WORKSPACE</div>
                        <h2>${esc(districtName)}</h2>
                        <p class="panel-sub">
                            Plant inventory, saved samples and assessment outcomes from the connected database
                        </p>
                    </div>

                    <button class="button-small" id="closeDistrictWorkspace">
                        Close workspace ×
                    </button>
                </div>

                <div class="stats-grid">
                    ${stat("Registered plants", num(plants.length), "Plants in this district", "⌖")}
                    ${stat("Total samples", num(samples.length), "Distinct saved samples", "⚗")}
                    ${stat("Assessed samples", num(assessed), "With WQI or safety result", "◈")}
                    ${stat("Average WQI", num(averageWqi), "Available WQI results", "⌁")}
                </div>

                <div class="dashboard-live-details">
                    <span>Safe: <b>${num(safeCount)}</b></span>
                    <span>Unsafe: <b>${num(unsafeCount)}</b></span>
                    <span>Safety pass rate: <b>${safetyRate}</b></span>
                    <span>Registered capacity: <b>${num(totalCapacity)} MLD</b></span>
                </div>

                ${panel(
                "Water plant inventory",
                "Registered plants and their district-level sample outcomes",
                table(
                    ["PLANT", "TYPE", "CAPACITY", "SAMPLES", "SAFE", "UNSAFE", "LOCATION"],
                    plantRows || `<tr><td colspan="7">No registered plants in this district.</td></tr>`
                )
            )}

                ${panel(
                "Recent district samples",
                "Latest ten distinct sample records",
                table(
                    ["SAMPLE", "PLANT", "DATE", "ASSESSMENT", "WQI", "SAFETY"],
                    recentRows || `<tr><td colspan="6">No sample records available.</td></tr>`
                )
            )}

                <p class="panel-sub">
                    Model-generated assessment outputs should be confirmed through
                    verified laboratory testing.
                </p>
            </section>
        `;

            $("#closeDistrictWorkspace").onclick = () => {
                target.innerHTML = "";
                $("#districtGrid").scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            };

        } catch (e) {
            target.innerHTML = notice(
                `Unable to load ${esc(districtName)} workspace: ${esc(e.message)}`,
                "warn"
            );
        }
    }


    async function samples() { shell(heading("LABORATORY RECORDS", "Water samples", "Search and filter actual sample records saved in the connected database.") + `<div id="sampleStatus">Loading samples…</div><div class="filter-row"><input id="sampleSearch" class="filter-input" placeholder="Search sample, plant or district"><select id="sampleSafetyFilter"><option value="">All safety verdicts</option><option>Safe</option><option>Unsafe</option></select><select id="sampleAssessmentFilter"><option value="">All assessment types</option><option>WQI</option><option>Water Safety</option></select></div><div id="sampleTable"></div>`); try { const d = await api("/samples?limit=1000"); const rows = d.samples || []; const draw = () => { const q = $("#sampleSearch").value.toLowerCase(), s = $("#sampleSafetyFilter").value, a = $("#sampleAssessmentFilter").value; const f = rows.filter(x => (`${x.source_sample_code} ${x.plant_name} ${x.district_name}`.toLowerCase().includes(q)) && (!s || x.safety_status === s) && (!a || x.assessment_type === a)); $("#sampleStatus").innerHTML = notice(`Showing ${f.length} of ${rows.length} database samples.`); $("#sampleTable").innerHTML = table(["SAMPLE ID", "PLANT / DISTRICT", "ASSESSMENT", "WQI", "SAFETY", "ANOMALY", "DATE", "DETAILS"], f.map(x => `<tr><td><b>${esc(x.source_sample_code)}</b></td><td>${esc(x.plant_name)}<small style="display:block">${esc(x.district_name)}</small></td><td>${esc(x.assessment_type || "—")}</td><td>${num(x.wqi_score)}</td><td>${esc(x.safety_status || "Pending")}</td><td>${Number(x.has_anomaly) ? "Flagged" : "—"}</td><td>${fmtDate(x.sample_date)}</td><td><button class="button-small" data-detail="${x.sample_id}">View</button></td></tr>`).join("") || `<tr><td colspan="8">No samples match these filters.</td></tr>`); $$('[data-detail]').forEach(b => b.onclick = () => sampleDetail(b.dataset.detail)) };["sampleSearch", "sampleSafetyFilter", "sampleAssessmentFilter"].forEach(id => $("#" + id).addEventListener("input", draw)); draw() } catch (e) { $("#sampleStatus").innerHTML = notice(esc(e.message), "warn") } }
    async function sampleDetail(id) {
        try {
            const d = await api(`/samples/${id}`);
            const s = d.sample;

            modal(`
            <h2>${esc(s.source_sample_code)}</h2>
            <p>${esc(s.plant_name)} · ${esc(s.district_name)} · ${fmtDate(s.sample_date)}</p>
            <p>WQI: ${num(s.wqi_score)} · Safety: ${esc(s.safety_status || "Not assessed")}</p>
            <h3>Measurements</h3>
            ${table(
                ["Parameter", "Value", "Unit"],
                d.measurements.map(m => `
                    <tr>
                        <td>${esc(m.parameter_name)}</td>
                        <td>${num(m.measured_value)}</td>
                        <td>${esc(m.unit?.trim() || "Unit not recorded")}</td>
                    </tr>
                `).join("")
            )}
            <h3>Anomaly review</h3>
            ${d.anomalies.length
                    ? d.anomalies.map(a => `<p>${esc(a.severity)} · ${esc(a.review_status)} — ${esc(a.reason)}</p>`).join("")
                    : "No anomaly record."
                }
        `);
        } catch (e) {
            alert(e.message);
        }
    }
    function modal(content) { const m = document.createElement("div"); m.className = "modal-backdrop"; m.innerHTML = `<section class="modal"><div class="modal-head"><b>Sample details</b><button class="modal-close">×</button></div>${content}</section>`; document.body.append(m); $(".modal-close", m).onclick = () => m.remove(); m.onclick = e => { if (e.target === m) m.remove() } }
    
    function loadGoogleMaps(apiKey) {
        return new Promise((resolve, reject) => {
            if (window.google && window.google.maps) return resolve(window.google.maps);
            const existing = document.querySelector('script[data-gmaps="true"]');
            if (existing) {
                existing.addEventListener("load", () => resolve(window.google.maps));
                existing.addEventListener("error", () => reject(new Error("Failed to load Google Maps API.")));
                return;
            }
            const script = document.createElement("script");
            script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
            script.async = true;
            script.defer = true;
            script.dataset.gmaps = "true";
            script.onload = () => resolve(window.google.maps);
            script.onerror = () => reject(new Error("Failed to load Google Maps API. Check your API key."));
            document.head.appendChild(script);
        });
    }


    async function openPlantHistory(plantId) {
        const existing = document.getElementById("plant-history-backdrop");
        if (existing) existing.remove();

        const backdrop = document.createElement("div");
        backdrop.id = "plant-history-backdrop";
        backdrop.className = "modal-backdrop";
        backdrop.innerHTML = `
            <section class="modal" role="dialog" aria-modal="true"
                aria-labelledby="plant-history-title"
                style="width:min(1100px,96vw);max-width:1100px;max-height:90vh;overflow:auto">
                <div class="modal-head">
                    <b id="plant-history-title">Plant historical intelligence</b>
                    <button class="modal-close" type="button" aria-label="Close">×</button>
                </div>
                <div id="plant-history-content">${notice("Loading complete plant history…")}</div>
            </section>`;
        document.body.append(backdrop);

        const close = () => backdrop.remove();
        $(".modal-close", backdrop).onclick = close;
        backdrop.addEventListener("click", event => {
            if (event.target === backdrop) close();
        });

        try {
            const data = await api(`/plants/${encodeURIComponent(plantId)}/history`);
            const p = data.plant;
            const s = data.summary;
            const samples = data.samples || [];
            const alerts = data.alerts || [];

            const historyChart = chart(
                samples
                    .filter(x => x.wqi_score !== null && x.wqi_score !== undefined)
                    .slice()
                    .reverse()
                    .map(x => ({
                        sample_code: x.source_sample_code,
                        sample_date: x.sample_date,
                        wqi_score: x.wqi_score
                    }))
            );

            const sampleRows = samples.map(sample => `
                <tr>
                    <td><b>${esc(sample.source_sample_code)}</b></td>
                    <td>${fmtDate(sample.sample_date)}</td>
                    <td>${esc(sample.assessment_type || "—")}</td>
                    <td>${num(sample.wqi_score)}</td>
                    <td>${esc(sample.safety_status || "Not assessed")}</td>
                    <td>${num(sample.measurements.length)}</td>
                    <td>
                        <button class="button-small" type="button"
                            data-plant-sample="${sample.sample_id}">Measurements</button>
                    </td>
                </tr>
                <tr id="plant-sample-measurements-${sample.sample_id}" hidden>
                    <td colspan="7">
                        ${sample.measurements.length ? table(
                            ["PARAMETER", "VALUE", "UNIT", "MEASURED AT"],
                            sample.measurements.map(m => `
                                <tr>
                                    <td>${esc(m.parameter_name)}</td>
                                    <td>${num(m.measured_value)}</td>
                                    <td>${esc(m.unit || "—")}</td>
                                    <td>${fmtDate(m.measured_at)}</td>
                                </tr>
                            `).join("")
                        ) : notice("No parameter measurements stored for this sample.")}
                        ${sample.anomalies.length ? `
                            <h4 style="margin:12px 0 6px">Anomaly review</h4>
                            ${sample.anomalies.map(a => `
                                <p><b>${esc(a.severity)}</b> · ${esc(a.review_status)} — ${esc(a.reason)}</p>
                            `).join("")}
                        ` : ""}
                        <p class="panel-sub">Model version: ${esc(sample.model_version || "—")}
                            · Upload: ${esc(sample.file_name || "—")}</p>
                    </td>
                </tr>
            `).join("");

            const alertRows = alerts.map(a => `
                <tr>
                    <td>${esc(a.alert_title)}</td>
                    <td>${esc(a.severity)}</td>
                    <td>${esc(a.status)}</td>
                    <td>${fmtDate(a.created_at)}</td>
                    <td>${esc(a.description || "—")}</td>
                </tr>
            `).join("");

            $("#plant-history-content", backdrop).innerHTML = `
                <div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px">
                    <div>
                        <div class="eyebrow">PLANT MONITORING HISTORY</div>
                        <h2 style="margin:4px 0">${esc(p.plant_name)}</h2>
                        <p class="panel-sub">${esc(p.plant_code)} · ${esc(p.district_name)} · ${esc(p.location || "Location not recorded")}</p>
                        <p class="panel-sub">${esc(p.plant_type || "Plant type not recorded")} · Capacity: ${num(p.capacity_mld)} MLD</p>
                        <p class="panel-sub">Map coordinates: ${num(p.latitude)}, ${num(p.longitude)}
                            <span style="display:inline-block;margin-left:6px;color:#9a6b1d">Approximate demo location</span>
                        </p>
                    </div>
                </div>
                <div class="stats-grid">
                    ${stat("Total samples", num(s.total_samples), "All saved plant samples", "⚗")}
                    ${stat("Assessed samples", num(s.assessed_samples), "With WQI or safety result", "◈")}
                    ${stat("Average WQI", num(s.average_wqi), "Available WQI results", "⌁")}
                    ${stat("Open alerts", num(s.open_alerts), "Plant-linked alerts", "!")}
                </div>
                <div class="dashboard-live-details">
                    <span>Safe: <b>${num(s.safe_samples)}</b></span>
                    <span>Unsafe: <b>${num(s.unsafe_samples)}</b></span>
                    <span>Samples with measurements: <b>${num(samples.filter(x => x.measurements.length).length)}</b></span>
                </div>
                <section class="panel" style="margin:18px 0">
                    <div class="panel-head"><div>
                        <h2>Historical WQI trend</h2>
                        <p class="panel-sub">Saved WQI assessments for this plant, ordered by sample date</p>
                    </div></div>
                    ${historyChart}
                </section>
                <section class="panel" style="margin:18px 0">
                    <div class="panel-head"><div>
                        <h2>Complete sample history</h2>
                        <p class="panel-sub">${samples.length} saved sample records. Expand Measurements to inspect individual parameter values.</p>
                    </div></div>
                    ${table(
                        ["SAMPLE", "DATE", "ASSESSMENT", "WQI", "SAFETY", "PARAMETERS", "DETAILS"],
                        sampleRows || `<tr><td colspan="7">No sample history is available for this plant.</td></tr>`
                    )}
                </section>
                <section class="panel" style="margin:18px 0">
                    <div class="panel-head"><div>
                        <h2>Plant alerts</h2>
                        <p class="panel-sub">Alerts associated with this plant</p>
                    </div></div>
                    ${table(
                        ["ALERT", "SEVERITY", "STATUS", "DATE", "DESCRIPTION"],
                        alertRows || `<tr><td colspan="5">No plant-linked alerts are recorded.</td></tr>`
                    )}
                </section>
                <p class="panel-sub">Synthetic demo records are illustrative and are not verified laboratory readings. Model-generated assessments require appropriate laboratory review.</p>
            `;

            $$("[data-plant-sample]", backdrop).forEach(button => {
                button.onclick = () => {
                    const row = $(`#plant-sample-measurements-${button.dataset.plantSample}`, backdrop);
                    if (row) {
                        row.hidden = !row.hidden;
                        button.textContent = row.hidden ? "Measurements" : "Hide measurements";
                    }
                };
            });
        } catch (error) {
            $("#plant-history-content", backdrop).innerHTML = notice(
                `Unable to load plant history: ${esc(error.message)}`,
                "warn"
            );
        }
    }


    async function mapPage() {
        shell(
            heading(
                "GEOGRAPHICAL MONITORING",
                "Water plant directory",
                "Plant coordinates are read from the connected database. Locations without verified coordinates are listed but not plotted."
            ) +
            `<div id="mapStatus">Loading plant locations…</div>
            <section class="panel" style="margin-bottom:24px">
                <div class="panel-head">
                    <div>
                        <h2>Interactive plant map</h2>
                        <p class="panel-sub">Click any marker or table row to inspect plant details</p>
                    </div>
                </div>
                <div id="googleMapCanvas" style="width:100%;height:460px;border-radius:12px;background:#eef5f5;display:flex;align-items:center;justify-content:center;color:#5b747d;">
                    Loading map…
                </div>
            </section>
            <div class="content-grid">
                <section class="panel"><h2>Registered plants</h2><div id="mapPlants"></div></section>
                <section class="panel"><h2>Coordinate coverage</h2><div id="mapCoverage"></div></section>
            </div>`
        );

        try {
            const [d, cfg] = await Promise.all([api("/map/plants"), api("/map/config")]);
            const plants = d.plants || [];
            const hasCoords = p =>
                p.latitude != null &&
                p.longitude != null &&
                Number.isFinite(Number(p.latitude)) &&
                Number.isFinite(Number(p.longitude));
            const locatedPlants = plants.filter(hasCoords);

            $("#mapStatus").innerHTML = notice(`${d.total} registered plants · ${d.located} have saved coordinates.`);
            $("#mapPlants").innerHTML = table(
                ["Plant", "District", "Location", "Coordinates"],
                plants.map(p => `
                    <tr data-plant-code="${esc(p.plant_code)}" style="${hasCoords(p) ? "cursor:pointer" : ""}">
                        <td>${esc(p.plant_name)}<small style="display:block">${esc(p.plant_code)}</small></td>
                        <td>${esc(p.district_name)}</td>
                        <td>${esc(p.location)}</td>
                        <td>${hasCoords(p) ? `${num(p.latitude)}, ${num(p.longitude)}` : "Not recorded"}</td>
                    </tr>
                `).join("")
            );

            $("#mapCoverage").innerHTML = `
                <div class="stat-value">${d.located}/${d.total}</div>
                <p class="panel-sub">Plants with saved latitude and longitude</p>
                ${d.located
                    ? notice("Coordinates are available and plotted on the map.")
                    : notice("No plant coordinates are currently stored. Add verified latitude and longitude to water_plants before plotting pins.", "warn")
                }
            `;

            const mapEl = $("#googleMapCanvas");
            if (!cfg.google_maps_api_key) {
                mapEl.innerHTML = notice("GOOGLE_MAPS_API_KEY is missing in your backend .env file.", "warn");
                return;
            }

            const gmaps = await loadGoogleMaps(cfg.google_maps_api_key);
            const map = new gmaps.Map(mapEl, {
                center: { lat: 17.8, lng: 79.1 },
                zoom: 7,
                mapTypeControl: true,
                streetViewControl: false
            });

            const infoWindow = new gmaps.InfoWindow();
            const bounds = new gmaps.LatLngBounds();
            const markersByCode = new Map();

            locatedPlants.forEach(p => {
                const pos = { lat: Number(p.latitude), lng: Number(p.longitude) };
                const marker = new gmaps.Marker({
                    position: pos,
                    map,
                    title: p.plant_name
                });

                const openInfo = () => {
                    infoWindow.setContent(`
                        <div style="font-family:sans-serif;line-height:1.4;min-width:180px">
                            <strong>${esc(p.plant_name)}</strong><br>
                            <small>${esc(p.plant_code)} · ${esc(p.district_name)}</small><br>
                            <span>Location: ${esc(p.location)}</span><br>
                            <span>Coords: ${num(p.latitude)}, ${num(p.longitude)}</span>
                        </div>
                    `);
                    infoWindow.open(map, marker);
                };

                marker.addListener("click", () => {
                    openInfo();
                    openPlantHistory(p.plant_id);
                });
                markersByCode.set(p.plant_code, { marker, pos, openInfo });
                bounds.extend(pos);
            });

            if (locatedPlants.length > 1) {
                map.fitBounds(bounds);
            } else if (locatedPlants.length === 1) {
                map.setCenter({ lat: Number(locatedPlants[0].latitude), lng: Number(locatedPlants[0].longitude) });
                map.setZoom(11);
            }

            $$("#mapPlants tr[data-plant-code]").forEach(row => {
                row.onclick = () => {
                    const entry = markersByCode.get(row.dataset.plantCode);
                    if (!entry) return;
                    map.panTo(entry.pos);
                    map.setZoom(12);
                    entry.openInfo();
                    const selectedPlant = plants.find(p => p.plant_code === row.dataset.plantCode);
                    if (selectedPlant) openPlantHistory(selectedPlant.plant_id);
                    mapEl.scrollIntoView({ behavior: "smooth", block: "center" });
                };
            });
        } catch (e) {
            $("#mapStatus").innerHTML = notice(esc(e.message), "warn");
        }
    }

    async function trends() {

    shell(
        heading(
            "ANALYTICS & PERFORMANCE",
            "Water quality trends",
            "Select a Telangana district to analyse its monthly WQI performance, while retaining the statewide comparison."
        ) +
        `<div id="trendStatus">Loading WQI analytics…</div>
        <div class="filter-row" style="margin-bottom:18px">
            <label for="trendDistrict" style="font-weight:600;align-self:center">Analyse district:</label>
            <select id="trendDistrict" class="filter-input" style="max-width:360px">
                <option value="">Telangana-wide overview</option>
            </select>
        </div>
        <div class="stats-grid" id="trendStats"></div>
        <div class="trends-grid">
            ${panel(
                "Monthly WQI trend",
                "Telangana-wide monthly average WQI across all monitored districts and plants",
                `<div id="trendChart"></div>`
            )}
            ${panel(
                "District-wise comparison",
                "Average WQI and samples analysed across Telangana",
                `<div id="districtComparison"></div>`
            )}
            ${panel(
                "Plant-wise comparison",
                "Average WQI and samples analysed across Telangana",
                `<div id="plantComparison"></div>`
            )}
        </div>`
    );

    function trendsChart(records) {
        if (!records || !records.length) {
            return notice("No WQI assessments are available for this selection.");
        }

        const w = 720, h = 280, p = 55;

        const x = i => records.length === 1
            ? w / 2
            : p + i * (w - 2 * p) / (records.length - 1);

        const y = value =>
            h - 75 - (Number(value) / 100) * (h - 115);

        const points = records.map((r, i) =>
            `${x(i)},${y(r.wqi_score)}`
        ).join(" ");

        const monthNames = [
            "Jan", "Feb", "Mar", "Apr", "May", "Jun",
            "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
        ];

        return `
            <div class="chart-wrap">
                <svg viewBox="0 0 ${w} ${h}"
                    role="img"
                    aria-label="Monthly average WQI trend">

                    ${[0, 25, 50, 75, 100].map(value => `
                        <line
                            x1="${p}"
                            x2="${w - p}"
                            y1="${y(value)}"
                            y2="${y(value)}"
                            stroke="#e6eeee"
                        />
                        <text
                            x="${p - 12}"
                            y="${y(value) + 4}"
                            text-anchor="end"
                            font-size="11"
                            fill="#718791"
                        >${value}</text>
                    `).join("")}

                    <polyline
                        points="${points}"
                        fill="none"
                        stroke="#168f91"
                        stroke-width="3"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    />

                    ${records.map((r, i) => {
                        const score = Number(r.wqi_score);
                        const parts = String(r.sample_date).split("-");
                        const label =
                            `${monthNames[Number(parts[1]) - 1]} ${parts[0]}`;

                        return `
                            <circle
                                cx="${x(i)}"
                                cy="${y(score)}"
                                r="5"
                                fill="#fff"
                                stroke="#168f91"
                                stroke-width="3"
                            >
                                <title>${label}: ${score.toFixed(2)} WQI</title>
                            </circle>

                            <text
                                x="${x(i)}"
                                y="${y(score) - 15}"
                                text-anchor="middle"
                                font-size="12"
                                font-weight="600"
                                fill="#168f91"
                            >${score.toFixed(2)}</text>

                            <text
                                x="${x(i)}"
                                y="${h - 35}"
                                text-anchor="middle"
                                font-size="12"
                                fill="#49636d"
                            >${label}</text>

                            <text
                                x="${x(i)}"
                                y="${h - 17}"
                                text-anchor="middle"
                                font-size="10"
                                fill="#82938e"
                            >
                                ${num(r.sample_count)}
                                ${Number(r.sample_count) === 1 ? "sample" : "samples"}
                            </text>
                        `;
                    }).join("")}
                </svg>
            </div>
        `;
    }

    function comparisonBars(rows, labelKey) {
        if (!rows || rows.length === 0) {
            return `<p class="trend-empty">No WQI assessments available yet.</p>`;
        }

        return `
            <div class="comparison-list">
                ${rows.map(row => {
                    const score = Number(row.average_wqi || 0);
                    const width = Math.max(0, Math.min(100, score));

                    return `
                        <div class="comparison-item">
                            <div class="comparison-heading">
                                <strong>${esc(row[labelKey])}</strong>
                                <span>${score.toFixed(2)} WQI</span>
                            </div>

                            <div class="comparison-track">
                                <div
                                    class="comparison-fill"
                                    style="width:${width}%"
                                ></div>
                            </div>

                            <div class="comparison-meta">
                                <span>${num(row.sample_count)} samples analysed</span>
                            </div>
                        </div>
                    `;
                }).join("")}
            </div>
        `;
    }

    function renderSelectedTrend(data, selectedName) {
        const summary = data.summary || {};
        const isOverall = !selectedName;

        $("#trendStats").innerHTML =
            stat(
                "Average WQI",
                summary.average_wqi == null
                    ? "—"
                    : Number(summary.average_wqi).toFixed(2),
                isOverall ? "Across Telangana" : `Across ${selectedName}`,
                "⌁"
            ) +
            stat(
                "Samples analysed",
                num(summary.assessed_samples),
                "WQI assessments only",
                "◈"
            );

        $("#trendChart").innerHTML = trendsChart(
            (data.wqi_by_month || []).map(x => ({
                wqi_score: x.average_wqi,
                sample_date: x.period,
                sample_count: x.sample_count
            }))
        );

        const chartPanel = $("#trendChart").closest(".panel");

        if (chartPanel) {
            const title = chartPanel.querySelector("h2");
            const subtitle = chartPanel.querySelector(".panel-sub");

            if (title) {
                title.textContent = isOverall
                    ? "Overall WQI trend"
                    : `${selectedName} WQI trend`;
            }

            if (subtitle) {
                subtitle.textContent = isOverall
                    ? "Telangana-wide monthly average WQI across all monitored districts and plants"
                    : `Monthly average WQI based only on assessed samples from ${selectedName}`;
            }
        }
    }

    try {
        const [overall, districtData] = await Promise.all([
            api("/trends/summary"),
            api("/districts")
        ]);

        const districtSelect = $("#trendDistrict");

        districtSelect.innerHTML =
            '<option value="">Telangana-wide overview</option>' +
            (districtData.districts || []).map(d =>
                `<option value="${d.district_id}">${esc(d.district_name)}</option>`
            ).join("");

        renderSelectedTrend(overall, "");

        $("#districtComparison").innerHTML =
            comparisonBars(overall.district_comparison, "district_name");

        $("#plantComparison").innerHTML =
            comparisonBars(overall.plant_comparison, "plant_name");

        $("#trendStatus").innerHTML = notice(
            `${districtData.total || 0} districts available. Select a district to view its individual monthly WQI trend.`
        );

        districtSelect.addEventListener("change", async () => {
            const districtId = districtSelect.value;

            if (!districtId) {
                renderSelectedTrend(overall, "");
                $("#trendStatus").innerHTML =
                    notice("Showing statewide WQI trend.");
                return;
            }

            const districtName =
                districtSelect.options[districtSelect.selectedIndex].text;

            $("#trendStatus").innerHTML =
                notice(`Loading WQI trend for ${esc(districtName)}…`);

            districtSelect.disabled = true;

            try {
                const selected = await api(
                    `/trends/district/${encodeURIComponent(districtId)}`
                );

                renderSelectedTrend(
                    selected,
                    selected.district.district_name
                );

                $("#trendStatus").innerHTML = notice(
                    `Showing monthly WQI performance for ${esc(selected.district.district_name)} only.`
                );

            } catch (e) {
                $("#trendStatus").innerHTML =
                    notice(esc(e.message), "warn");

            } finally {
                districtSelect.disabled = false;
            }
        });

    } catch (e) {
        $("#trendStatus").innerHTML =
            notice(esc(e.message), "warn");
    }
    }

    async function upload() { shell(heading("LABORATORY DATA SUBMISSION", "Upload sample data", "Select a registered plant, choose an assessment, download its CSV template and submit it for ML assessment.") + `<div class="content-grid"><section class="panel"><div class="field"><label for="plantSelect">Step 1 · Water plant</label><select id="plantSelect"><option value="">Loading registered plants…</option></select></div><div class="field"><label for="assessmentType">Step 2 · Assessment type</label><select id="assessmentType"><option value="WQI">WQI & Water Usage</option><option value="Water Safety">Water Safety</option></select></div><button class="button-small" id="downloadTemplate">Download CSV template</button><p id="templateStatus" class="panel-sub"></p><div class="field"><label for="sampleDate">Step 3 · Sample date</label><input type="date" id="sampleDate" value="${new Date().toISOString().slice(0, 10)}"></div><div class="field"><label for="csvFile">Step 4 · Choose CSV file</label><input type="file" id="csvFile" accept=".csv,text/csv"></div><div id="csvPreview"></div><div class="button-row"><button class="button-small" id="validateCsv">Validate CSV</button><button class="button-small button-teal" id="submitCsv" disabled>Upload & run assessment</button></div><div id="uploadMessage"></div></section><section class="panel"><h2>Upload requirements</h2><p>WQI requires sample_id and the eight WQI parameters. Water Safety requires sample_id and the twenty safety parameters.</p><p>Plant details and location are supplied by the selected plant record. The backend validates the file, runs the existing assessment helpers and stores the resulting records.</p><p class="panel-sub">Use verified laboratory measurements. A model result is not a substitute for laboratory confirmation.</p></section></div>`); try { const p = await api("/plants"); $("#plantSelect").innerHTML = '<option value="">Select a plant</option>' + p.plants.map(x => `<option value="${x.plant_id}">${esc(x.plant_name)} — ${esc(x.district_name)}</option>`).join("") } catch (e) { $("#uploadMessage").innerHTML = notice(esc(e.message), "warn"); return } const wqi = ["ph", "ec", "chloride", "sulphate", "hardness", "calcium", "magnesium", "sodium"], safe = ["aluminium", "ammonia", "arsenic", "barium", "cadmium", "chloramine", "chromium", "copper", "flouride", "bacteria", "viruses", "lead", "nitrates", "nitrites", "mercury", "perchlorate", "radium", "selenium", "silver", "uranium"]; let file = null, valid = false; const fields = () => $("#assessmentType").value === "WQI" ? wqi : safe; $("#downloadTemplate").onclick = () => { if (!$("#plantSelect").value) { $("#templateStatus").textContent = "Select a plant first."; return } downloadCsv("aqua-insight-" + ($("#assessmentType").value === "WQI" ? "wqi" : "water-safety") + "-template.csv", [["sample_id", ...fields()], ["SAMPLE-001", ...fields().map(k => k === "ph" ? "7.2" : k === "ec" ? "320" : "")]]); $("#templateStatus").textContent = "Template downloaded." }; $("#csvFile").onchange = () => { file = $("#csvFile").files[0]; valid = false; $("#submitCsv").disabled = true; $("#csvPreview").textContent = file ? `Selected ${file.name} (${(file.size / 1024).toFixed(1)} KB)` : "" }; $("#validateCsv").onclick = async () => { if (!file || !$("#plantSelect").value) { $("#uploadMessage").innerHTML = notice("Select a plant and CSV file.", "warn"); return } try { const rows = parseCsv(await file.text()), head = rows[0].map(x => x.trim().toLowerCase()), expected = ["sample_id", ...fields()], missing = expected.filter(x => !head.includes(x)); if (missing.length) throw Error("Missing columns: " + missing.join(", ")); if (rows.length < 2) throw Error("CSV contains no data rows."); const dup = head.length !== new Set(head).size; if (dup) throw Error("Duplicate CSV headers found."); valid = true; $("#submitCsv").disabled = false; $("#csvPreview").innerHTML = notice(`${rows.length - 1} data rows. Required headers found. Backend will perform full validation.`) } catch (e) { valid = false; $("#submitCsv").disabled = true; $("#csvPreview").innerHTML = notice(esc(e.message), "warn") } }; $("#submitCsv").onclick = async () => { if (!valid) return; const fd = new FormData(); fd.append("file", file); fd.append("assessment_type", $("#assessmentType").value); fd.append("user_id", "1"); fd.append("plant_id", $("#plantSelect").value); fd.append("sample_date", $("#sampleDate").value); $("#submitCsv").disabled = true; $("#uploadMessage").innerHTML = notice("Uploading CSV, running models and saving assessment results…"); try { const d = await api("/upload-csv", { method: "POST", body: fd }); $("#uploadMessage").innerHTML = notice(`Upload completed. Upload ID ${d.upload_id}; ${d.total_samples} samples; ${d.total_measurements} measurements; ${d.total_assessments} assessments; ${d.anomalies_detected} anomalies; ${d.alerts_created} alerts.`); valid = false; $("#csvPreview").textContent = ""; $("#csvFile").value = ""; file = null } catch (e) { $("#uploadMessage").innerHTML = notice(esc(e.message), "warn"); $("#submitCsv").disabled = false } } }
    function parseCsv(t) { t = t.replace(/^\uFEFF/, ""); const rows = []; let row = [], cell = "", q = false; for (let i = 0; i < t.length; i++) { const c = t[i], n = t[i + 1]; if (q) { if (c === '"' && n === '"') { cell += '"'; i++ } else if (c === '"') q = false; else cell += c } else if (c === '"') q = true; else if (c === ",") { row.push(cell); cell = "" } else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = "" } else cell += c } row.push(cell.replace(/\r$/, "")); if (row.some(x => x !== "")) rows.push(row); return rows }
    function downloadCsv(name, rows) { const csv = rows.map(r => r.map(v => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(",")).join("\r\n"), url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })), a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url) }
    async function alerts() {
        shell(
            heading(
                "OVERSIGHT",
                "Alerts & investigations",
                "Create operational alerts, review model-generated alerts and track their status."
            ) + `
            <div class="panel" style="margin-bottom:18px">
                <div class="panel-head">
                    <div>
                        <h2>Create a new alert</h2>
                        <p class="panel-sub">Raise a plant-linked alert for an issue that needs attention.</p>
                    </div>
                    <button class="button-small button-teal" id="toggleCreateAlert" type="button">＋ Create alert</button>
                </div>
                <div id="createAlertPanel" style="display:none">
                    <div class="filter-row" style="display:flex;flex-wrap:wrap;gap:14px;align-items:end">
                        <label class="field" style="min-width:220px;flex:1">Water treatment plant
                            <select id="newAlertPlant" required><option value="">Loading plants…</option></select>
                        </label>
                        <label class="field" style="min-width:180px;flex:1">Severity
                            <select id="newAlertSeverity" required>
                                <option value="Medium" selected>Medium</option>
                                <option value="Low">Low</option>
                                <option value="High">High</option>
                                <option value="Critical">Critical</option>
                            </select>
                        </label>
                    </div>
                    <label class="field" for="newAlertTitle">Alert title
                        <input id="newAlertTitle" type="text" maxlength="200" minlength="3" placeholder="e.g. Turbidity reading requires verification" required>
                    </label>
                    <label class="field" for="newAlertDescription">Description
                        <textarea id="newAlertDescription" rows="3" placeholder="Describe the issue, observation or action required."></textarea>
                    </label>
                    <div class="button-row">
                        <button class="button-small button-teal" id="submitNewAlert" type="button">Save alert</button>
                        <button class="button-small" id="cancelNewAlert" type="button">Cancel</button>
                    </div>
                    <div id="createAlertFeedback" aria-live="polite"></div>
                </div>
            </div>
            <div id="alertStatus">Loading alerts…</div>
            <div id="alertFeedback" aria-live="polite"></div>
            <div class="filter-row">
                <input id="alertSearch" class="filter-input" placeholder="Search alert, plant or district">
                <select id="alertState">
                    <option value="">All statuses</option>
                    <option>Open</option><option>Acknowledged</option><option>Resolved</option>
                </select>
            </div>
            <div id="alertTable"></div>`
        );

        const createPanel = $("#createAlertPanel");
        const feedback = $("#createAlertFeedback");
        let rows = [];

        const closeCreatePanel = () => {
            createPanel.style.display = "none";
            feedback.innerHTML = "";
        };

        $("#toggleCreateAlert").onclick = () => {
            createPanel.style.display = createPanel.style.display === "none" ? "block" : "none";
        };
        $("#cancelNewAlert").onclick = closeCreatePanel;

        try {
            const [alertData, plantData] = await Promise.all([
                api("/alerts?limit=200"),
                api("/plants")
            ]);
            rows = alertData.alerts || [];
            const plants = plantData.plants || [];
            $("#newAlertPlant").innerHTML = '<option value="">Select a water treatment plant</option>' +
                plants.map(p => `<option value="${p.plant_id}">${esc(p.plant_name)} — ${esc(p.district_name)}</option>`).join("");

            const draw = () => {
                const q = $("#alertSearch").value.toLowerCase().trim();
                const status = $("#alertState").value;
                const filtered = rows.filter(a =>
                    (`${a.alert_title} ${a.plant_name} ${a.district_name} ${a.description || ""}`.toLowerCase().includes(q)) &&
                    (!status || a.status === status)
                );
                $("#alertStatus").innerHTML = notice(`${filtered.length} alerts from the connected database.`);
                $("#alertTable").innerHTML = table(
                    ["ALERT", "PLANT / DISTRICT", "SEVERITY", "STATUS", "CREATED", "ACTION"],
                    filtered.map(a => `
                        <tr>
                            <td><b>#${a.alert_id}</b><small style="display:block">${esc(a.alert_title)}</small><small>${esc(a.description || "")}</small></td>
                            <td>${esc(a.plant_name)}<small style="display:block">${esc(a.district_name)}</small></td>
                            <td>${esc(a.severity)}</td>
                            <td>${esc(a.status)}</td>
                            <td>${fmtDate(a.created_at)}</td>
                            <td>
                                <select data-alert-status="${a.alert_id}">
                                    <option ${a.status === "Open" ? "selected" : ""}>Open</option>
                                    <option ${a.status === "Acknowledged" ? "selected" : ""}>Acknowledged</option>
                                    <option ${a.status === "Resolved" ? "selected" : ""}>Resolved</option>
                                </select>
                                <button class="button-small" data-save-alert="${a.alert_id}" type="button">Save</button>
                            </td>
                        </tr>`).join("") || '<tr><td colspan="6">No alerts found.</td></tr>'
                );

                $$('[data-save-alert]').forEach(button => {
                    button.onclick = async () => {
                        const id = button.dataset.saveAlert;
                        const nextStatus = $(`[data-alert-status="${id}"]`).value;
                        button.disabled = true;
                        try {
                            await api(`/alerts/${id}/status`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ status: nextStatus })
                            });
                            const item = rows.find(a => String(a.alert_id) === id);
                            if (item) item.status = nextStatus;
                            $("#alertFeedback").innerHTML = notice(`Alert #${id} status updated successfully.`);
                            draw();
                        } catch (error) {
                            $("#alertFeedback").innerHTML = notice(esc(error.message), "warn");
                            button.disabled = false;
                        }
                    };
                });
            };

            $("#submitNewAlert").onclick = async () => {
                const plantId = $("#newAlertPlant").value;
                const title = $("#newAlertTitle").value.trim();
                const description = $("#newAlertDescription").value.trim();
                const severity = $("#newAlertSeverity").value;

                if (!plantId || title.length < 3) {
                    feedback.innerHTML = notice("Select a plant and enter an alert title with at least 3 characters.", "warn");
                    return;
                }

                const submit = $("#submitNewAlert");
                submit.disabled = true;
                submit.textContent = "Saving…";
                feedback.innerHTML = notice("Saving the new alert…");
                try {
                    const result = await api("/alerts", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            plant_id: Number(plantId),
                            alert_title: title,
                            description: description || null,
                            severity
                        })
                    });
                    if (result.alert) rows.unshift(result.alert);
                    $("#newAlertTitle").value = "";
                    $("#newAlertDescription").value = "";
                    $("#newAlertPlant").value = "";
                    closeCreatePanel();
                    $("#alertFeedback").innerHTML = notice(`Alert #${result.alert.alert_id} created successfully. It is now visible in the alerts list.`);
                    draw();
                } catch (error) {
                    feedback.innerHTML = notice(esc(error.message), "warn");
                } finally {
                    submit.disabled = false;
                    submit.textContent = "Save alert";
                }
            };

            ["alertSearch", "alertState"].forEach(id => $("#" + id).addEventListener("input", draw));
            draw();
        } catch (error) {
            $("#alertStatus").innerHTML = notice(esc(error.message), "warn");
        }
    }
    async function audits() {
        shell(heading("GOVERNANCE & TRACEABILITY", "Audit management", "Assign government audits to a reported alert or conduct a general inspection of any registered water treatment plant.") + `
            <section class="panel" style="margin-bottom:18px">
                <div class="panel-head"><div><h2>Assign a government audit</h2><p class="panel-sub">Choose whether this audit follows an alert or is a routine plant inspection.</p></div></div>
                <div class="filter-row" style="display:flex;flex-wrap:wrap;gap:14px;align-items:end">
                    <label class="field" style="min-width:180px;flex:1">Audit type<select id="auditTargetType"><option value="Alert">Alert-linked audit</option><option value="Water Plant">General water plant audit</option></select></label>
                    <label class="field" style="min-width:240px;flex:2">Alert / water plant<select id="auditTarget"><option value="">Loading…</option></select></label>
                    <label class="field" style="min-width:200px;flex:1">Assign to officer<select id="auditOfficer"><option value="">Loading officers…</option></select></label>
                </div>
                <label class="field" for="auditTitle">Audit title<input id="auditTitle" maxlength="200" placeholder="e.g. Verify high arsenic alert / Routine plant inspection" required></label>
                <div class="filter-row" style="display:flex;flex-wrap:wrap;gap:14px;align-items:end">
                    <label class="field" style="min-width:180px;flex:1">Due date<input id="auditDueDate" type="date"></label>
                    <label class="field" style="min-width:240px;flex:3">Notes<textarea id="auditNotes" rows="2" placeholder="Scope, observations to verify, documents required…"></textarea></label>
                </div>
                <div class="button-row"><button class="button-small button-teal" id="assignAudit" type="button">Assign audit</button></div>
                <div id="auditFormFeedback" aria-live="polite"></div>
            </section>
            <section class="panel" style="margin-bottom:18px"><div class="panel-head"><div><h2>Assigned audits</h2><p class="panel-sub">Alert investigations and general water-plant inspection assignments.</p></div></div><div id="auditAssignments">Loading assignments…</div></section>
            <section class="panel"><div class="panel-head"><div><h2>Audit activity history</h2><p class="panel-sub">Alerts raised, audit assignments and other recorded government actions.</p></div></div><div id="auditTable">Loading audit history…</div></section>`);
        const targetType = $("#auditTargetType"), target = $("#auditTarget"), feedback = $("#auditFormFeedback");
        let options = { alerts: [], plants: [], users: [] };
        const populateTargets = () => {
            const isAlert = targetType.value === "Alert";
            const list = isAlert ? options.alerts : options.plants;
            target.innerHTML = '<option value="">Select ' + (isAlert ? 'an alert' : 'a water plant') + '</option>' + list.map(x => `<option value="${isAlert ? x.alert_id : x.plant_id}">${isAlert ? `#${x.alert_id} · ${esc(x.alert_title)} — ${esc(x.plant_name)}` : esc(x.plant_name)}</option>`).join("");
            if (!$("#auditTitle").value && target.value) { const selected = list[0]; if (selected) $("#auditTitle").value = isAlert ? `Investigation: ${selected.alert_title}` : `Government inspection: ${selected.plant_name}`; }
        };
        const renderAssignments = rows => {
            $("#auditAssignments").innerHTML = rows.length ? table(["AUDIT", "TYPE / TARGET", "ASSIGNED OFFICER", "DUE DATE", "STATUS", "NOTES"], rows.map(a => `<tr><td><b>${esc(a.audit_title)}</b><small style="display:block">Assignment #${a.assignment_id}</small></td><td>${esc(a.target_type)}<small style="display:block">${esc(a.target_name || a.plant_name || `#${a.target_id}`)}</small></td><td>${esc(a.assigned_to_name)}<small style="display:block">${esc(a.assigned_to_role)}</small></td><td>${fmtDate(a.due_date)}</td><td>${esc(a.status)}</td><td>${esc(a.notes || "—")}</td></tr>`).join("")) : notice("No audits have been assigned yet.");
        };
        try {
            const [opt, history, assignments] = await Promise.all([api("/audit-options"), api("/audits?limit=500"), api("/audit-assignments?limit=500")]);
            options = opt; targetType.addEventListener("change", populateTargets); populateTargets();
            $("#auditOfficer").innerHTML = '<option value="">Select an officer</option>' + options.users.map(u => `<option value="${u.user_id}">${esc(u.full_name)} — ${esc(u.role)}</option>`).join("");
            renderAssignments(assignments.assignments || []);
            const logRows = history.audits || [];
            $("#auditTable").innerHTML = logRows.length ? table((history.columns || Object.keys(logRows[0])).map(x => x.replaceAll("_", " ").toUpperCase()), logRows.map(r => `<tr>${(history.columns || Object.keys(logRows[0])).map(k => `<td>${esc(r[k] ?? "—")}</td>`).join("")}</tr>`).join("")) : notice("No activity has been recorded yet.");
            $("#auditStatus")?.remove();
            $("#assignAudit").onclick = async () => {
                const payload = { audit_title: $("#auditTitle").value.trim(), target_type: targetType.value, target_id: Number(target.value), assigned_to: Number($("#auditOfficer").value), notes: $("#auditNotes").value.trim() || null, due_date: $("#auditDueDate").value || null };
                if (payload.audit_title.length < 3 || !payload.target_id || !payload.assigned_to) { feedback.innerHTML = notice("Enter an audit title, choose a target and select an officer.", "warn"); return; }
                const btn = $("#assignAudit"); btn.disabled = true; btn.textContent = "Assigning…";
                try {
                    await api("/audit-assignments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
                    feedback.innerHTML = notice("Audit assigned successfully and recorded in the audit activity history.");
                    $("#auditTitle").value = ""; $("#auditNotes").value = ""; $("#auditDueDate").value = "";
                    const [freshAssignments, freshHistory] = await Promise.all([api("/audit-assignments?limit=500"), api("/audits?limit=500")]);
                    renderAssignments(freshAssignments.assignments || []);
                    const rr = freshHistory.audits || [];
                    $("#auditTable").innerHTML = rr.length ? table((freshHistory.columns || Object.keys(rr[0])).map(x => x.replaceAll("_", " ").toUpperCase()), rr.map(r => `<tr>${(freshHistory.columns || Object.keys(rr[0])).map(k => `<td>${esc(r[k] ?? "—")}</td>`).join("")}</tr>`).join("")) : notice("No activity has been recorded yet.");
                } catch (e) { feedback.innerHTML = notice(esc(e.message), "warn"); }
                finally { btn.disabled = false; btn.textContent = "Assign audit"; }
            };
        } catch (e) { $("#auditAssignments").innerHTML = notice(esc(e.message), "warn"); $("#auditTable").innerHTML = ""; }
    }

    async function reports() {
        shell(
            heading("REPORTING", "Reports", "Filter saved water-quality records and export the results.") +
            `<div id="reportStatus">Loading report controls…</div>
            <section class="panel">
                <div class="panel-head"><div><h2>Report filters</h2><p class="panel-sub">Choose a district, date range and assessment type.</p></div></div>
                <div class="filter-row" style="display:flex;flex-wrap:wrap;gap:12px;align-items:end">
                    <label class="field" style="min-width:190px;flex:1">District<select id="reportDistrict"><option value="">All districts</option></select></label>
                    <label class="field" style="min-width:150px;flex:1">From date<input type="date" id="reportFrom"></label>
                    <label class="field" style="min-width:150px;flex:1">To date<input type="date" id="reportTo"></label>
                    <label class="field" style="min-width:160px;flex:1">Assessment<select id="reportAssessment"><option value="">All assessments</option><option value="WQI">WQI</option><option value="Water Safety">Water Safety</option></select></label>
                    <button class="button-small button-teal" id="runReport">Apply filters</button>
                    <button class="button-small" id="resetReport">Reset</button>
                </div>
            </section>
            <div class="stats-grid" id="reportStats"></div>
            <section class="panel"><div class="panel-head"><div><h2>Sample assessment records</h2><p class="panel-sub" id="sampleReportCaption">Filtered records from the database</p></div><button class="button-small" id="exportSamples" disabled>Download samples CSV</button></div><div id="sampleReport"></div></section>
            <div class="content-grid">
                <section class="panel"><div class="panel-head"><div><h2>Related alerts</h2><p class="panel-sub">Alerts associated with the filtered plants and period</p></div><button class="button-small" id="exportAlerts" disabled>Export CSV</button></div><div id="alertReport"></div></section>
                <section class="panel"><div class="panel-head"><div><h2>Detected anomalies</h2><p class="panel-sub">Model-flagged samples in this report</p></div><button class="button-small" id="exportAnomalies" disabled>Export CSV</button></div><div id="anomalyReport"></div></section>
            </div>`
        );

        let current = { samples: [], alerts: [], anomalies: [], summary: {} };
        const setStatus = (message, kind = "") => { $("#reportStatus").innerHTML = message ? notice(esc(message), kind) : ""; };
        const exportRows = (filename, headers, rows) => downloadCsv(filename, [headers, ...rows]);

        try {
            const districtsData = await api("/districts");
            const districtRows = districtsData.districts || [];
            $("#reportDistrict").innerHTML = '<option value="">All districts</option>' + districtRows.map(d => `<option value="${esc(d.district_id)}">${esc(d.district_name)}</option>`).join("");
        } catch (e) {
            setStatus("Could not load district filters: " + e.message, "warn");
            return;
        }

        const render = async () => {
            const query = new URLSearchParams();
            if ($("#reportDistrict").value) query.set("district_id", $("#reportDistrict").value);
            if ($("#reportFrom").value) query.set("from_date", $("#reportFrom").value);
            if ($("#reportTo").value) query.set("to_date", $("#reportTo").value);
            if ($("#reportAssessment").value) query.set("assessment_type", $("#reportAssessment").value);
            setStatus("Generating report from the connected database…");
            $("#runReport").disabled = true;
            try {
                const data = await api("/reports/data" + (query.toString() ? "?" + query.toString() : ""));
                current = { samples: data.samples || [], alerts: data.alerts || [], anomalies: data.anomalies || [], summary: data.summary || {} };
                const s = current.summary;
                $("#reportStats").innerHTML =
                    stat("Samples", num(s.total_samples), "Matching records", "⚗") +
                    stat("Assessed", num(s.assessed_samples), "Samples with results", "◈") +
                    stat("Average WQI", num(s.average_wqi), "Among matching WQI results", "⌁") +
                    stat("Unsafe samples", num(s.unsafe_samples), "Recorded unsafe results", "!");
                $("#sampleReportCaption").textContent = `${current.samples.length} records returned${data.record_limit ? ` · maximum ${num(data.record_limit)} rows` : ""}`;
                $("#sampleReport").innerHTML = current.samples.length ? table(
                    ["SAMPLE", "DATE", "PLANT", "DISTRICT", "ASSESSMENT", "WQI", "SAFETY"],
                    current.samples.map(x => `<tr><td>${esc(x.source_sample_code)}</td><td>${fmtDate(x.sample_date)}</td><td>${esc(x.plant_name)}</td><td>${esc(x.district_name)}</td><td>${esc(x.assessment_type || "—")}</td><td>${num(x.wqi_score)}</td><td>${esc(x.safety_status || "—")}</td></tr>`).join("")
                ) : notice("No sample records match these filters.");
                $("#alertReport").innerHTML = current.alerts.length ? table(
                    ["ALERT", "PLANT", "SEVERITY", "STATUS", "CREATED"],
                    current.alerts.map(x => `<tr><td>${esc(x.alert_title)}<small style="display:block">#${num(x.alert_id)}</small></td><td>${esc(x.plant_name)}</td><td>${esc(x.severity)}</td><td>${esc(x.status)}</td><td>${fmtDate(x.created_at)}</td></tr>`).join("")
                ) : notice("No related alerts were found.");
                $("#anomalyReport").innerHTML = current.anomalies.length ? table(
                    ["SAMPLE", "PLANT", "DATE", "SEVERITY", "REVIEW STATUS", "REASON"],
                    current.anomalies.map(x => `<tr><td>${esc(x.source_sample_code)}</td><td>${esc(x.plant_name)}</td><td>${fmtDate(x.sample_date)}</td><td>${esc(x.severity)}</td><td>${esc(x.review_status)}</td><td>${esc(x.reason)}</td></tr>`).join("")
                ) : notice("No anomalies were found in the matching samples.");
                $("#exportSamples").disabled = !current.samples.length;
                $("#exportAlerts").disabled = !current.alerts.length;
                $("#exportAnomalies").disabled = !current.anomalies.length;
                setStatus(`Report generated successfully. ${current.samples.length} samples, ${current.alerts.length} alerts and ${current.anomalies.length} anomalies.`);
            } catch (e) {
                setStatus(e.message, "warn");
                $("#reportStats").innerHTML = "";
                $("#sampleReport").innerHTML = "";
                $("#alertReport").innerHTML = "";
                $("#anomalyReport").innerHTML = "";
            } finally {
                $("#runReport").disabled = false;
            }
        };

        $("#runReport").onclick = render;
        $("#resetReport").onclick = () => {
            $("#reportDistrict").value = "";
            $("#reportFrom").value = "";
            $("#reportTo").value = "";
            $("#reportAssessment").value = "";
            render();
        };
        $("#exportSamples").onclick = () => exportRows("aqua-insight-sample-report.csv",
            ["Sample ID", "Sample Code", "Date", "Plant", "District", "Assessment", "WQI", "Safety", "Model"],
            current.samples.map(x => [x.sample_id, x.source_sample_code, x.sample_date, x.plant_name, x.district_name, x.assessment_type, x.wqi_score, x.safety_status, x.model_version]));
        $("#exportAlerts").onclick = () => exportRows("aqua-insight-alert-report.csv",
            ["Alert ID", "Title", "Description", "Plant", "Severity", "Status", "Created"],
            current.alerts.map(x => [x.alert_id, x.alert_title, x.description, x.plant_name, x.severity, x.status, x.created_at]));
        $("#exportAnomalies").onclick = () => exportRows("aqua-insight-anomaly-report.csv",
            ["Sample", "Plant", "Date", "Severity", "Review Status", "Reason"],
            current.anomalies.map(x => [x.source_sample_code, x.plant_name, x.sample_date, x.severity, x.review_status, x.reason]));
        render();
    }
    const renderers = { dashboard, districts, map: mapPage, samples, trends, upload, alerts, audits, reports }; (renderers[page] || dashboard)();
})();








