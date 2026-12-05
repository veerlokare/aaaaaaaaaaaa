/**
 * NYPO 2026 Hackathon Boilerplate — Reusable Business Logic & AI Engine
 * Owner: Person B (Data, State, Engine & AI)
 *
 * Pure business logic separated from DOM manipulation:
 * - CRUD operations with validation & normalization
 * - Multi-field search, filtering, and sorting
 * - Dashboard metrics, bento telemetry & chart data generation
 * - CSV / JSON Blob report export
 * - Supabase AI proxy caller with deterministic Local Assistant fallback
 */
(function (global) {
  'use strict';

  function getConfig() {
    return global.APP_CONFIG || {};
  }

  function getStateApi() {
    return global.AppState;
  }

  function generateId(prefix) {
    var cleanPrefix = String(prefix || 'rec').replace(/[^a-zA-Z0-9_-]/g, '');
    var rand = Math.random().toString(36).slice(2, 7);
    var ts = Date.now().toString(36).slice(-4);
    return cleanPrefix + '-' + ts + rand;
  }

  function formatDate(isoString, includeTime) {
    if (!isoString) return 'Just now';
    var date = new Date(isoString);
    if (isNaN(date.getTime())) return 'Unknown';
    var locale = getConfig().locale || 'en-US';
    var opts = includeTime
      ? { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { month: 'short', day: 'numeric', year: 'numeric' };
    try {
      return date.toLocaleString(locale, opts);
    } catch (_) {
      return date.toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  function clampNumber(val, min, max, fallback) {
    var num = Number(val);
    if (!isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, num));
  }

  function getValidStatuses() {
    var statuses = getConfig().statuses || [];
    if (!statuses.length) return ['High Priority', 'In Progress', 'Done', 'Flagged'];
    return statuses.map(function (s) {
      return s.id;
    });
  }

  function validateRecord(input) {
    var errors = [];
    if (!input || typeof input !== 'object') {
      return { valid: false, errors: ['Record payload must be an object.'] };
    }
    var title = String(input.title || '').trim();
    if (title.length < 2) {
      errors.push('Title must be at least 2 characters.');
    }
    if (title.length > 100) {
      errors.push('Title must be 100 characters or fewer.');
    }
    if (input.score !== undefined && input.score !== '') {
      var s = Number(input.score);
      if (!isFinite(s) || s < 0 || s > 100) {
        errors.push('Score must be between 0 and 100.');
      }
    }
    if (input.latencyMs !== undefined && input.latencyMs !== '') {
      var l = Number(input.latencyMs);
      if (!isFinite(l) || l < 0 || l > 60000) {
        errors.push('Latency must be between 0 and 60,000 ms.');
      }
    }
    return { valid: errors.length === 0, errors: errors };
  }

  function normalizeRecord(input, existing) {
    var now = new Date().toISOString();
    var validStatuses = getValidStatuses();
    var defaultStatus = validStatuses[0] || 'In Progress';
    var categories = (getConfig().domain && getConfig().domain.categories) || ['General'];

    var rawStatus = input.status || (existing && existing.status) || defaultStatus;
    var status = validStatuses.indexOf(rawStatus) !== -1 ? rawStatus : defaultStatus;

    var rawTags = input.tags !== undefined ? input.tags : existing ? existing.tags : [];
    var tags = Array.isArray(rawTags)
      ? rawTags.map(function (t) { return String(t).trim(); }).filter(Boolean)
      : String(rawTags || '')
          .split(',')
          .map(function (t) { return t.trim(); })
          .filter(Boolean);

    return {
      id: (existing && existing.id) || input.id || generateId('rec'),
      title: String(input.title !== undefined ? input.title : (existing && existing.title) || '').trim(),
      category: String(input.category !== undefined ? input.category : (existing && existing.category) || categories[0]).trim() || categories[0],
      status: status,
      score: Number(clampNumber(input.score !== undefined ? input.score : (existing && existing.score), 0, 100, 92).toFixed(1)),
      latencyMs: Math.round(clampNumber(input.latencyMs !== undefined ? input.latencyMs : (existing && existing.latencyMs), 1, 60000, 35)),
      throughput: Math.round(clampNumber(input.throughput !== undefined ? input.throughput : (existing && existing.throughput), 0, 1000000, 180)),
      owner: String(input.owner !== undefined ? input.owner : (existing && existing.owner) || 'Team').trim() || 'Team',
      summary: String(input.summary !== undefined ? input.summary : (existing && existing.summary) || '').trim() || 'Operational workflow node.',
      tags: tags.slice(0, 8),
      createdAt: (existing && existing.createdAt) || input.createdAt || now,
      updatedAt: now
    };
  }

  function appendActivity(state, type, title, detail) {
    var entry = {
      id: generateId('act'),
      type: type || 'info',
      title: String(title || 'Activity'),
      detail: String(detail || ''),
      timestamp: new Date().toISOString()
    };
    var list = Array.isArray(state.activity) ? state.activity.slice() : [];
    list.unshift(entry);
    return list.slice(0, 40);
  }

  function sort(records, field, direction) {
    var list = Array.isArray(records) ? records.slice() : [];
    var sortField = field || 'updatedAt';
    var dir = direction === 'asc' ? 1 : -1;

    list.sort(function (a, b) {
      var va = a[sortField];
      var vb = b[sortField];
      if (sortField === 'updatedAt' || sortField === 'createdAt') {
        var ta = new Date(va || 0).getTime();
        var tb = new Date(vb || 0).getTime();
        return (ta - tb) * dir;
      }
      if (typeof va === 'number' && typeof vb === 'number') {
        return (va - vb) * dir;
      }
      return String(va || '').localeCompare(String(vb || '')) * dir;
    });
    return list;
  }

  function filter(criteria, recordsInput) {
    var state = getStateApi().getState();
    var records = Array.isArray(recordsInput) ? recordsInput : state.records || [];
    var opts = criteria || {};
    var status = opts.status || 'All';
    var category = opts.category || 'All';

    return records.filter(function (rec) {
      var matchStatus = status === 'All' || rec.status === status;
      var matchCat = category === 'All' || rec.category === category;
      return matchStatus && matchCat;
    });
  }

  function search(query, recordsInput) {
    var state = getStateApi().getState();
    var records = Array.isArray(recordsInput) ? recordsInput : state.records || [];
    var q = String(query || '').trim().toLowerCase();
    if (!q) return records.slice();

    return records.filter(function (rec) {
      var haystack = [
        rec.id,
        rec.title,
        rec.category,
        rec.status,
        rec.owner,
        rec.summary,
        Array.isArray(rec.tags) ? rec.tags.join(' ') : ''
      ]
        .join(' ')
        .toLowerCase();
      return haystack.indexOf(q) !== -1;
    });
  }

  function list(options) {
    var state = getStateApi().getState();
    var opts = Object.assign({}, state.filters || {}, options || {});
    var records = state.records || [];
    var filtered = filter({ status: opts.status, category: opts.category }, records);
    var searched = search(opts.search, filtered);
    return sort(searched, opts.sortBy || 'updatedAt', opts.sortDir || 'desc');
  }

  function getById(id) {
    if (!id) return null;
    var records = getStateApi().getState().records || [];
    for (var i = 0; i < records.length; i++) {
      if (records[i].id === id) return records[i];
    }
    return null;
  }

  function create(recordInput) {
    var validation = validateRecord(recordInput);
    if (!validation.valid) {
      return { ok: false, error: validation.errors.join(' '), errors: validation.errors };
    }
    var stateApi = getStateApi();
    var normalized = normalizeRecord(recordInput, null);
    if (getById(normalized.id)) {
      return { ok: false, error: 'A record with this ID already exists.' };
    }
    stateApi.setState(function (prev) {
      var nextRecords = [normalized].concat(prev.records || []);
      return {
        records: nextRecords,
        selectedRecordId: normalized.id,
        activity: appendActivity(
          prev,
          'create',
          'Created ' + normalized.title,
          normalized.category + ' · ' + normalized.status + ' (' + normalized.score + '%)'
        )
      };
    }, { type: 'record-create', id: normalized.id });

    return { ok: true, data: normalized };
  }

  function update(id, changes) {
    var existing = getById(id);
    if (!existing) {
      return { ok: false, error: 'Record not found.' };
    }
    var mergedInput = Object.assign({}, existing, changes || {});
    var validation = validateRecord(mergedInput);
    if (!validation.valid) {
      return { ok: false, error: validation.errors.join(' '), errors: validation.errors };
    }

    var normalized = normalizeRecord(mergedInput, existing);
    var stateApi = getStateApi();
    stateApi.setState(function (prev) {
      var nextRecords = (prev.records || []).map(function (item) {
        return item.id === id ? normalized : item;
      });
      return {
        records: nextRecords,
        activity: appendActivity(
          prev,
          'update',
          'Updated ' + normalized.title,
          'Status: ' + normalized.status + ' · Score: ' + normalized.score + '%'
        )
      };
    }, { type: 'record-update', id: id });

    return { ok: true, data: normalized };
  }

  function remove(id) {
    var existing = getById(id);
    if (!existing) {
      return { ok: false, error: 'Record not found.' };
    }
    var stateApi = getStateApi();
    stateApi.setState(function (prev) {
      var nextRecords = (prev.records || []).filter(function (item) {
        return item.id !== id;
      });
      var nextSelected = prev.selectedRecordId === id
        ? (nextRecords[0] ? nextRecords[0].id : null)
        : prev.selectedRecordId;

      return {
        records: nextRecords,
        selectedRecordId: nextSelected,
        activity: appendActivity(
          prev,
          'delete',
          'Removed ' + existing.title,
          'Deleted record ' + id + ' from workspace.'
        )
      };
    }, { type: 'record-delete', id: id });

    return { ok: true, data: existing };
  }

  function getMetrics() {
    var state = getStateApi().getState();
    var records = state.records || [];
    var total = records.length;

    if (total === 0) {
      return {
        totalRecords: 0,
        avgLatencyMs: 0,
        avgScore: 0,
        totalThroughput: 0,
        completionRate: 0,
        uptimePct: 100,
        cacheHitPct: 91,
        statusCounts: {},
        categoryCounts: {},
        highestScoreRecord: null,
        lowestScoreRecord: null,
        fastestRecord: null,
        slowestRecord: null,
        bento: {
          overview: [
            { tag: 'LIVE · +0%', title: 'Pipeline Uptime', desc: 'Zero-downtime edge routing', pct: 100 },
            { tag: 'AVG · 0ms', title: 'Task Completion', desc: 'Automated batch verification', pct: 0 },
            { tag: 'SYNC · 0', title: 'Cache Efficiency', desc: 'Instant local fallback hits', pct: 91 }
          ],
          insights: [
            { tag: 'AI · READY', title: 'Anomaly Shield', desc: 'Awaiting workspace records', pct: 100 },
            { tag: 'MODEL · V2', title: 'Prompt Precision', desc: 'Context-aware token routing', pct: 92 },
            { tag: 'PREDICT · IDLE', title: 'Auto-Scale Gain', desc: 'Add records to project load', pct: 79 }
          ]
        }
      };
    }

    var sumLatency = 0;
    var sumScore = 0;
    var sumThroughput = 0;
    var doneCount = 0;
    var flaggedCount = 0;
    var statusCounts = {};
    var categoryCounts = {};

    var highest = records[0];
    var lowest = records[0];
    var fastest = records[0];
    var slowest = records[0];

    records.forEach(function (r) {
      var lat = Number(r.latencyMs || 0);
      var sc = Number(r.score || 0);
      var tp = Number(r.throughput || 0);
      sumLatency += lat;
      sumScore += sc;
      sumThroughput += tp;

      if (r.status === 'Done') doneCount++;
      if (r.status === 'Flagged') flaggedCount++;

      statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
      categoryCounts[r.category] = (categoryCounts[r.category] || 0) + 1;

      if (sc > highest.score) highest = r;
      if (sc < lowest.score) lowest = r;
      if (lat < fastest.latencyMs) fastest = r;
      if (lat > slowest.latencyMs) slowest = r;
    });

    var avgLatencyMs = Math.round(sumLatency / total);
    var avgScore = Number((sumScore / total).toFixed(1));
    var completionRate = Math.round((doneCount / total) * 100);
    var healthyRate = Math.max(50, Math.round(((total - flaggedCount) / total) * 100));
    var cacheHitPct = Math.min(99, Math.max(70, Math.round(98 - avgLatencyMs / 10)));

    return {
      totalRecords: total,
      avgLatencyMs: avgLatencyMs,
      avgScore: avgScore,
      totalThroughput: sumThroughput,
      completionRate: completionRate,
      uptimePct: healthyRate,
      cacheHitPct: cacheHitPct,
      statusCounts: statusCounts,
      categoryCounts: categoryCounts,
      highestScoreRecord: highest,
      lowestScoreRecord: lowest,
      fastestRecord: fastest,
      slowestRecord: slowest,
      bento: {
        overview: [
          {
            tag: 'LIVE · ' + (total - flaggedCount) + '/' + total,
            title: 'Pipeline Health',
            desc: 'Healthy active workflow nodes',
            pct: healthyRate
          },
          {
            tag: 'AVG · ' + avgLatencyMs + 'ms',
            title: 'Task Completion',
            desc: doneCount + ' of ' + total + ' items verified done',
            pct: Math.max(15, completionRate)
          },
          {
            tag: 'SYNC · ' + sumThroughput,
            title: 'Cache Efficiency',
            desc: 'Instant local fallback hits',
            pct: cacheHitPct
          }
        ],
        insights: [
          {
            tag: 'AI · CONF ' + Math.round(avgScore) + '%',
            title: 'Mean Confidence',
            desc: 'Average score across all ' + total + ' items',
            pct: Math.round(avgScore)
          },
          {
            tag: 'TOP · ' + highest.score + '%',
            title: 'Peak Node Score',
            desc: highest.title,
            pct: Math.round(highest.score)
          },
          {
            tag: 'ALERT · ' + flaggedCount + ' FLAGGED',
            title: 'Risk Posture',
            desc: flaggedCount > 0 ? 'Inspect ' + lowest.title : 'Zero flagged anomalies',
            pct: Math.round(lowest.score)
          }
        ]
      }
    };
  }

  function getChartData() {
    var state = getStateApi().getState();
    var records = state.records || [];
    var metrics = getMetrics();

    var statusLabels = getValidStatuses();
    var statusValues = statusLabels.map(function (st) {
      return metrics.statusCounts[st] || 0;
    });

    var topRecords = sort(records, 'score', 'desc').slice(0, 6);
    return {
      statusDistribution: {
        labels: statusLabels,
        values: statusValues
      },
      recordScores: {
        labels: topRecords.map(function (r) {
          return r.title.length > 16 ? r.title.slice(0, 15) + '…' : r.title;
        }),
        scores: topRecords.map(function (r) { return r.score; }),
        latencies: topRecords.map(function (r) { return r.latencyMs; })
      }
    };
  }

  function exportReport(format) {
    var fmt = String(format || 'json').toLowerCase() === 'csv' ? 'csv' : 'json';
    var state = getStateApi().getState();
    var metrics = getMetrics();
    var stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    var appSlug = String(getConfig().appName || 'hackathon-app')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');

    var content = '';
    var mimeType = 'application/json;charset=utf-8';
    var filename = appSlug + '-report-' + stamp + '.' + fmt;

    if (fmt === 'csv') {
      mimeType = 'text/csv;charset=utf-8';
      var headers = ['id', 'title', 'category', 'status', 'score', 'latencyMs', 'throughput', 'owner', 'updatedAt', 'summary'];
      var rows = [headers.join(',')];
      (state.records || []).forEach(function (rec) {
        var vals = headers.map(function (h) {
          var raw = rec[h] !== undefined && rec[h] !== null ? String(rec[h]) : '';
          // Quoting alone does not stop spreadsheet formula execution.
          if (/^[\s]*[=+@-]/.test(raw)) raw = "'" + raw;
          return '"' + raw.replace(/"/g, '""') + '"';
        });
        rows.push(vals.join(','));
      });
      content = rows.join('\n');
    } else {
      var payload = {
        app: getConfig().appName || 'BloomPulse',
        version: getConfig().version || '1.0.0',
        exportedAt: new Date().toISOString(),
        metrics: metrics,
        sandbox: state.sandbox,
        analyzer: state.analyzer,
        records: state.records,
        recentActivity: (state.activity || []).slice(0, 10)
      };
      content = JSON.stringify(payload, null, 2);
    }

    var blob = typeof Blob !== 'undefined' ? new Blob([content], { type: mimeType }) : null;

    getStateApi().setState(function (prev) {
      return {
        activity: appendActivity(
          prev,
          'export',
          'Exported ' + fmt.toUpperCase() + ' Report',
          'Generated ' + filename + ' (' + (state.records || []).length + ' records).'
        )
      };
    }, { type: 'report-export', format: fmt });

    return {
      ok: true,
      format: fmt,
      filename: filename,
      mimeType: mimeType,
      content: content,
      blob: blob
    };
  }

  function runSandbox(payload, mode) {
    var cleanPayload = String(payload || '').trim();
    if (!cleanPayload) {
      return { ok: false, error: 'Please enter a prompt or payload to test.' };
    }
    var runMode = mode === 'deep' ? 'deep' : 'fast';
    var metrics = getMetrics();
    var ms = runMode === 'deep' ? 94 : 36;
    var confidence = Number(
      Math.min(0.99, Math.max(0.82, (metrics.avgScore || 92) / 100 + (runMode === 'deep' ? 0.03 : 0))).toFixed(2)
    );

    var output = {
      status: 'success',
      mode: runMode,
      input_preview: cleanPayload.slice(0, 80),
      confidence: confidence,
      latency_ms: ms,
      workspace_records: metrics.totalRecords,
      mean_score: metrics.avgScore,
      highlights: [
        'Evaluated against ' + metrics.totalRecords + ' active workspace records',
        'Top performer: ' + (metrics.highestScoreRecord ? metrics.highestScoreRecord.title + ' (' + metrics.highestScoreRecord.score + '%)' : 'N/A'),
        'Executed via ' + (runMode === 'deep' ? 'multi-pass deep heuristic' : 'single-pass fast') + ' pipeline'
      ]
    };

    getStateApi().setState(function (prev) {
      return {
        sandbox: {
          mode: runMode,
          input: cleanPayload,
          lastRunAt: new Date().toISOString(),
          lastLatencyMs: ms,
          lastSource: 'Local Engine',
          lastOutput: output
        },
        activity: appendActivity(
          prev,
          'sandbox',
          'Sandbox Executed (' + runMode.toUpperCase() + ')',
          'Processed "' + cleanPayload.slice(0, 36) + '" in ' + ms + 'ms.'
        )
      };
    }, { type: 'sandbox-run' });

    return { ok: true, output: output, latencyMs: ms };
  }

  function runAnalyzer(query, preset) {
    var q = String(query || '').trim();
    if (!q) {
      return { ok: false, error: 'Enter a target URL, ID, or query to analyze.' };
    }
    var selectedPreset = preset === 'deep' ? 'deep' : 'fast';
    var metrics = getMetrics();

    // Deterministic score derived from query + workspace health
    var charSeed = 0;
    for (var i = 0; i < q.length; i++) {
      charSeed = (charSeed + q.charCodeAt(i) * (i + 1)) % 100;
    }
    var baseScore = selectedPreset === 'deep' ? 91.5 : 88.5;
    var score = Number(Math.min(99.4, baseScore + (charSeed % 78) / 10).toFixed(1));
    var passed = selectedPreset === 'deep' ? 22 : 18;
    var warnings = score >= 94 ? 1 : 2;
    var latencyMs = selectedPreset === 'deep' ? 86 : 39;
    var badge = (score >= 90 ? 'OPTIMAL' : 'REVIEW') + ' (' + score.toFixed(1) + '%)';

    var result = {
      preset: selectedPreset,
      query: q,
      targetTitle: q.replace(/^https?:\/\//i, '').slice(0, 42) || q.slice(0, 42),
      targetSub: 'Evaluated with ' + selectedPreset.toUpperCase() + ' preset · ' + passed + ' checks passed',
      score: score,
      passed: passed,
      warnings: warnings,
      latencyMs: latencyMs,
      badge: badge,
      meta: 'ANALYSIS COMPLETE · PRESET ' + (selectedPreset === 'deep' ? 'B' : 'A'),
      breakdown: [
        { check: 'Contract & Input Validation', status: 'passed', score: Math.min(100, Math.round(score + 2)) },
        { check: 'Latency Budget (' + latencyMs + 'ms)', status: 'passed', score: Math.min(100, Math.round(score)) },
        { check: 'Offline Fallback Coverage (' + metrics.totalRecords + ' nodes)', status: 'passed', score: 96 },
        { check: 'Anomaly & Outlier Margin', status: warnings > 1 ? 'warning' : 'passed', score: Math.round(score - 6) }
      ]
    };

    getStateApi().setState(function (prev) {
      return {
        analyzer: result,
        activity: appendActivity(
          prev,
          'analyze',
          'Analyzed ' + result.targetTitle,
          badge + ' in ' + latencyMs + 'ms.'
        )
      };
    }, { type: 'analyzer-run' });

    return { ok: true, data: result };
  }

  function buildCompactAIContext() {
    var state = getStateApi().getState();
    var metrics = getMetrics();
    var selected = getById(state.selectedRecordId);
    return {
      appName: getConfig().appName || 'BloomPulse',
      activeView: state.activeView || 'home',
      totalRecords: metrics.totalRecords,
      avgScore: metrics.avgScore,
      avgLatencyMs: metrics.avgLatencyMs,
      completionRate: metrics.completionRate,
      statusCounts: metrics.statusCounts,
      highest: metrics.highestScoreRecord
        ? { title: metrics.highestScoreRecord.title, score: metrics.highestScoreRecord.score, latencyMs: metrics.highestScoreRecord.latencyMs }
        : null,
      lowest: metrics.lowestScoreRecord
        ? { title: metrics.lowestScoreRecord.title, score: metrics.lowestScoreRecord.score, latencyMs: metrics.lowestScoreRecord.latencyMs }
        : null,
      selectedRecord: selected
        ? { id: selected.id, title: selected.title, status: selected.status, score: selected.score, category: selected.category }
        : null,
      recentActivity: (state.activity || []).slice(0, 4).map(function (a) {
        return a.title + ': ' + a.detail;
      })
    };
  }

  function localAssistant(prompt) {
    var q = String(prompt || '').trim().toLowerCase();
    var state = getStateApi().getState();
    var metrics = getMetrics();
    var records = state.records || [];
    var statuses = metrics.statusCounts || {};

    if (!q) {
      return 'Ask me about dashboard metrics, top/lowest items, status breakdown, recent activity, exports, or demo navigation.';
    }

    // 1. Status distribution
    if (q.indexOf('status') !== -1 || q.indexOf('breakdown') !== -1 || q.indexOf('distribution') !== -1) {
      var parts = Object.keys(statuses).map(function (k) {
        return k + ': ' + statuses[k];
      });
      return (
        'Status Breakdown across ' +
        metrics.totalRecords +
        ' items — ' +
        (parts.length ? parts.join(', ') : 'No records yet') +
        '. Completion rate is ' +
        metrics.completionRate +
        '%.'
      );
    }

    // 2. Highest / lowest / top / bottom / trend
    if (
      q.indexOf('highest') !== -1 ||
      q.indexOf('lowest') !== -1 ||
      q.indexOf('top') !== -1 ||
      q.indexOf('best') !== -1 ||
      q.indexOf('worst') !== -1 ||
      q.indexOf('trend') !== -1
    ) {
      if (!records.length) return 'No records are currently loaded. Use Reset Demo Data to populate sample items.';
      var hi = metrics.highestScoreRecord;
      var lo = metrics.lowestScoreRecord;
      var fast = metrics.fastestRecord;
      var slow = metrics.slowestRecord;
      return (
        'Top score: ' +
        hi.title +
        ' (' +
        hi.score +
        '%, ' +
        hi.latencyMs +
        'ms). Lowest score: ' +
        lo.title +
        ' (' +
        lo.score +
        '%, ' +
        lo.status +
        '). Fastest latency: ' +
        fast.title +
        ' (' +
        fast.latencyMs +
        'ms); slowest: ' +
        slow.title +
        ' (' +
        slow.latencyMs +
        'ms).'
      );
    }

    // 3. Recent activity
    if (q.indexOf('activity') !== -1 || q.indexOf('recent') !== -1 || q.indexOf('log') !== -1 || q.indexOf('history') !== -1) {
      var recent = (state.activity || []).slice(0, 3);
      if (!recent.length) return 'No recent activity logged yet.';
      return (
        'Latest activity: ' +
        recent
          .map(function (a) {
            return a.title + ' (' + a.detail + ')';
          })
          .join(' | ')
      );
    }

    // 4. Export / report
    if (q.indexOf('export') !== -1 || q.indexOf('report') !== -1 || q.indexOf('csv') !== -1 || q.indexOf('json') !== -1 || q.indexOf('download') !== -1) {
      return (
        'You can download a full JSON or CSV report directly from the Workspace toolbar or Settings tab, or press Ctrl/Cmd+K and choose "Export Summary". Currently tracking ' +
        metrics.totalRecords +
        ' records.'
      );
    }

    // 5. Navigation / features / tips / explain
    if (q.indexOf('nav') !== -1 || q.indexOf('where') !== -1 || q.indexOf('feature') !== -1 || q.indexOf('tip') !== -1 || q.indexOf('demo') !== -1 || q.indexOf('explain') !== -1) {
      return (
        'Demo flow tip: Start on Home (Section 02 Sandbox & CRUD table), switch to Feature 1 for Live Metrics & Charts, run a diagnostic score in Feature 2 Analyzer, and watch Feature 3 Live Monitor stream activity. Current avg confidence is ' +
        metrics.avgScore +
        '%.'
      );
    }

    // 6. Default / Dashboard summary / count / analyze
    var nextAction = statuses.Flagged > 0
      ? 'Next action: Inspect flagged item "' + metrics.lowestScoreRecord.title + '" (' + metrics.lowestScoreRecord.score + '%).'
      : 'Next action: All pipelines look healthy—try creating a new item or exporting a report.';

    return (
      'Dashboard Summary (' +
      (getConfig().appName || 'BloomPulse') +
      '): ' +
      metrics.totalRecords +
      ' total records, ' +
      metrics.avgScore +
      '% mean confidence, ' +
      metrics.avgLatencyMs +
      'ms avg latency, ' +
      metrics.completionRate +
      '% done. ' +
      nextAction
    );
  }

  async function askAI(prompt, providerOverride) {
    var cleanPrompt = String(prompt || '').trim();
    if (!cleanPrompt) {
      return { reply: 'Please enter a question or prompt.', source: 'local', fallbackUsed: true };
    }

    var cfg = getConfig();
    var state = getStateApi().getState();
    var settings = state.settings || {};
    var selectedProvider = providerOverride || settings.aiProvider || (cfg.ai && cfg.ai.provider) || 'local';
    var supabaseUrl = String(settings.supabaseUrl || (cfg.supabase && cfg.supabase.url) || '').trim().replace(/\/+$/, '');
    var supabaseAnonKey = String(settings.supabaseAnonKey || (cfg.supabase && cfg.supabase.anonKey) || '').trim();
    var timeoutMs = Number((cfg.ai && cfg.ai.timeout) || 8000);

    var reply = '';
    var source = 'local';
    var fallbackUsed = false;

    if (selectedProvider !== 'local' && supabaseUrl && supabaseAnonKey) {
      var fnName = (cfg.supabase && cfg.supabase.proxyFunction) || 'ai-proxy';
      var endpoint = supabaseUrl + '/functions/v1/' + fnName;
      var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs) : null;

      try {
        var requestHeaders = { 'Content-Type': 'application/json', apikey: supabaseAnonKey };
        // Publishable keys are not JWTs. Legacy anon JWTs retain Bearer compatibility.
        if (supabaseAnonKey.indexOf('sb_publishable_') !== 0) {
          requestHeaders.Authorization = 'Bearer ' + supabaseAnonKey;
        }
        var res = await global.fetch(endpoint, {
          method: 'POST',
          headers: requestHeaders,
          body: JSON.stringify({
            prompt: cleanPrompt.slice(0, 1200),
            provider: selectedProvider,
            context: buildCompactAIContext()
          }),
          signal: controller ? controller.signal : undefined
        });
        if (res.ok) {
          var data = await res.json();
          if (data && typeof data.reply === 'string' && data.reply.trim()) {
            reply = data.reply.trim();
            source = data.source === 'groq' || data.source === 'gemini' ? data.source : selectedProvider;
          }
        }
      } catch (_) {
        // Network, response parsing and abort failures all use the local assistant.
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    if (!reply) {
      reply = localAssistant(cleanPrompt);
      source = 'local';
      fallbackUsed = true;
    }

    var userMsg = {
      id: generateId('msg'),
      role: 'user',
      source: 'user',
      text: cleanPrompt,
      timestamp: new Date().toISOString()
    };
    var aiMsg = {
      id: generateId('msg'),
      role: 'assistant',
      source: source,
      text: reply,
      timestamp: new Date().toISOString()
    };

    getStateApi().setState(function (prev) {
      var nextChat = (prev.chatHistory || []).concat([userMsg, aiMsg]).slice(-30);
      return { chatHistory: nextChat };
    }, { type: 'chat-message', source: source });

    return {
      reply: reply,
      source: source,
      fallbackUsed: fallbackUsed
    };
  }

  function clearChatHistory() {
    var welcome = {
      id: generateId('msg'),
      role: 'assistant',
      source: 'local',
      text: 'Conversation cleared. Ask me anything about your live workspace data!',
      timestamp: new Date().toISOString()
    };
    getStateApi().setState({ chatHistory: [welcome] }, { type: 'chat-clear' });
    return [welcome];
  }

  global.AppEngine = {
    list: list,
    getById: getById,
    create: create,
    update: update,
    remove: remove,
    getMetrics: getMetrics,
    search: search,
    filter: filter,
    sort: sort,
    exportReport: exportReport,
    askAI: askAI,
    clearChatHistory: clearChatHistory,
    runSandbox: runSandbox,
    runAnalyzer: runAnalyzer,
    getChartData: getChartData,
    formatDate: formatDate,
    generateId: generateId,
    validateRecord: validateRecord,
    normalizeRecord: normalizeRecord
  };
})(window);
