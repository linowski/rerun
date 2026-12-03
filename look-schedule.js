/**
 * Group sequential look schedule: when each look happens, the observed relative lift (and p-value)
 * needed to ship there, and the lift below which to stop. Used by the power planner and the
 * alpha + MDE sweet spots lesson there; here, the rerun panel's power plan (index.html).
 * Copied from changeandmeasure components/; keep both in step. Depends on stats-utils.js (normalCDF).
 */

/**
 * Rows for a look schedule. Lifts come from the z boundaries: SE at look k = SE at the end / sqrt(t).
 *   bounds        - { efficacy, futility } z boundaries per look (SequentialDesign.bounds)
 *   seFinal       - SE of the relative lift at the last look
 *   maxPerGroup   - users per arm at the last look
 *   dailyPerGroup - users per arm per day; 0 or missing leaves the days unknown
 *   margin        - non-inferiority margin (decimal), shifts every lift down
 *   pFactor       - 2 to report two-sided p-values, as platforms do; 1 for one-sided
 */
function buildLookRows(opts) {
    const b = opts.bounds, looks = b.efficacy.length;
    const margin = opts.margin || 0, pFactor = opts.pFactor || 1;
    return b.efficacy.map(function(c, i) {
        const t = (i + 1) / looks;
        const perGroup = Math.ceil(opts.maxPerGroup * t);
        const seLook = opts.seFinal / Math.sqrt(t);
        const f = b.futility[i];
        return {
            look: i + 1,
            days: opts.dailyPerGroup > 0 ? Math.ceil(perGroup / opts.dailyPerGroup) : null,
            perGroup: perGroup,
            shipP: pFactor * (1 - normalCDF(c)),
            shipLift: c * seLook - margin,  // Observed relative lift that clears the ship bound
            stopLift: Number.isFinite(f) ? f * seLook - margin : null
        };
    });
}

function formatLookP(p) {
    return p < 0.001 ? Number(p.toPrecision(1)).toString() : p.toFixed(3);
}

function formatLookWhen(days) {
    if (days === null) return '—';
    // Whole weeks, rounded up: full weekly cycles, and a later look only adds sample
    return days < 7 ? 'Day ' + days : 'Wk ' + Math.ceil(days / 7);
}

/** Observed relative lift as a signed percent, e.g. "+1.4%" */
function formatLookLift(x) {
    return (x >= 0 ? '+' : '') + (x * 100).toFixed(1) + '%';
}

/** Table markup from numeric rows; `note` is trusted static text. */
function renderLookScheduleTable(rows, note) {
    const body = rows.map(function(r) {
        return '<tr>' +
            '<td>' + r.look + '</td>' +
            '<td>' + formatLookWhen(r.days) + '</td>' +
            '<td>' + r.perGroup.toLocaleString() + '</td>' +
            '<td>' + formatLookLift(r.shipLift) + ' <span class="text-muted">(p &lt; ' + formatLookP(r.shipP) + ')</span></td>' +
            '<td>' + (r.stopLift === null ? 'Else stop' : formatLookLift(r.stopLift)) + '</td>' +
            '</tr>';
    }).join('');
    return '<table class="table-look-schedule">' +
        '<thead><tr><th>Look</th><th>When</th><th>Min users / arm</th><th>Ship if lift &gt;</th><th>Stop if lift &lt;</th></tr></thead>' +
        '<tbody>' + body + '</tbody>' +
        '</table>' +
        (note ? '<small>' + note + '</small>' : '');
}
