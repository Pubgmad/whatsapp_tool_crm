'use client';
import { useEffect, useMemo, useState } from 'react';
import { Plus, Save, Trash2, ChevronLeft, ChevronRight, UsersRound } from 'lucide-react';
import './audience-segment-composer.css';

/** Primary conditions for WhatsApp Automation audiences. Purchase kept out of the default picker. */
const TYPES = [
  ['permission', 'Consent'],
  ['tags', 'Tags'],
  ['source', 'Source'],
  ['attribute', 'Contact field'],
  ['last_active', 'Last active'],
  ['created', 'Created date'],
  ['engagement', 'Campaign engagement']
];

function uid() { return crypto.randomUUID(); }
function condition(type = 'tags') {
  const defaults = {
    permission: { value: 'marketable' },
    tags: { mode: 'any', values: '' },
    source: { values: '' },
    last_active: { withinDays: '' },
    created: { withinDays: '' },
    engagement: { campaignId: '', event: 'read', match: 'matched', withinDays: '' },
    attribute: { key: '', operator: 'equals', value: '' },
    purchase: { value: 'purchased', withinDays: '' }
  };
  return { rowId: uid(), type, ...defaults[type] };
}
function group(operator = 'and', children = []) { return { rowId: uid(), type: 'group', operator, children }; }
function updateTree(node, id, change) {
  if (node.rowId === id) return change(node);
  if (node.type !== 'group') return node;
  return { ...node, children: node.children.map((child) => updateTree(child, id, change)) };
}
function countNodes(node) {
  return 1 + (node.type === 'group' ? node.children.reduce((sum, child) => sum + countNodes(child), 0) : 0);
}
function hasEngagement(node) {
  if (!node) return false;
  if (node.type === 'engagement') return true;
  if (node.type === 'group') return node.children.some(hasEngagement);
  return false;
}
function payload(node) {
  if (node.type === 'group') return { type: 'group', operator: node.operator, children: node.children.map(payload) };
  const result = { ...node };
  delete result.rowId;
  if (['tags', 'source'].includes(node.type)) {
    result.values = String(node.values || '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
  }
  return result;
}
function hydrate(node) {
  if (!node || typeof node !== 'object') return group('and', [condition('permission'), condition('tags')]);
  if (node.type === 'group') {
    const children =
      Array.isArray(node.children) && node.children.length
        ? node.children.map(hydrate)
        : [condition('permission'), condition('tags')];
    return { rowId: uid(), type: 'group', operator: node.operator === 'or' ? 'or' : 'and', children };
  }
  const type = TYPES.some(([value]) => value === node.type) || node.type === 'purchase' ? node.type : 'tags';
  const base = condition(type === 'purchase' ? 'purchase' : type);
  const next = { ...base, ...node, rowId: uid(), type };
  if (['tags', 'source'].includes(next.type) && Array.isArray(node.values)) next.values = node.values.join(', ');
  return next;
}
function blankComposer() {
  // Start with consent-only so match preview works immediately; users add tags/fields next.
  return group('and', [condition('permission')]);
}

function ConditionFields({ node, campaigns, known, onChange }) {
  if (node.type === 'permission') {
    return (
      <label>
        Who can be messaged
        <select value={node.value} onChange={(event) => onChange({ value: event.target.value })}>
          <option value="marketable">Opted-in / marketable only</option>
          <option value="blocked">Suppressed only</option>
          <option value="all">All contacts</option>
        </select>
      </label>
    );
  }
  if (node.type === 'tags') {
    return (
      <>
        <label>
          Tags <span className="fieldHint">comma-separated</span>
          <input required value={node.values} onChange={(event) => onChange({ values: event.target.value })} placeholder="vip, lead" />
        </label>
        <label>
          Match
          <select value={node.mode} onChange={(event) => onChange({ mode: event.target.value })}>
            <option value="any">Any tag</option>
            <option value="all">All tags</option>
          </select>
        </label>
      </>
    );
  }
  if (node.type === 'source') {
    return (
      <label>
        Sources <span className="fieldHint">comma-separated</span>
        <input required value={node.values} onChange={(event) => onChange({ values: event.target.value })} placeholder="import, website" />
      </label>
    );
  }
  if (['last_active', 'created'].includes(node.type)) {
    return (
      <label>
        Within days
        <input required type="number" min={1} max={3650} value={node.withinDays} onChange={(event) => onChange({ withinDays: event.target.value })} />
      </label>
    );
  }
  if (node.type === 'purchase') {
    return (
      <>
        <label>
          Order match
          <select value={node.value} onChange={(event) => onChange({ value: event.target.value })}>
            <option value="purchased">Has captured payment</option>
            <option value="not_purchased">No captured payment</option>
          </select>
        </label>
        <label>
          Within days (optional)
          <input type="number" min={1} max={3650} value={node.withinDays} onChange={(event) => onChange({ withinDays: event.target.value })} />
        </label>
      </>
    );
  }
  if (node.type === 'attribute') {
    return (
      <>
        <label>
          Field key
          <input required maxLength={100} pattern="[a-zA-Z0-9_-]+" value={node.key} onChange={(event) => onChange({ key: event.target.value })} placeholder="city" />
        </label>
        <label>
          Operator
          <select value={node.operator} onChange={(event) => onChange({ operator: event.target.value })}>
            {[
              ['equals', 'Equals'],
              ['not_equals', 'Does not equal'],
              ['contains', 'Contains'],
              ['exists', 'Exists'],
              ['missing', 'Missing']
            ].map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {!['exists', 'missing'].includes(node.operator) && (
          <label>
            Value
            <input required maxLength={2000} value={node.value} onChange={(event) => onChange({ value: event.target.value })} />
          </label>
        )}
      </>
    );
  }
  return (
    <>
      <label>
        Campaign
        <select required value={node.campaignId} onChange={(event) => onChange({ campaignId: event.target.value })}>
          <option value="">Select campaign</option>
          {node.campaignId && !campaigns.some((item) => item.id === node.campaignId) && (
            <option value={node.campaignId}>{known[node.campaignId] || node.campaignId}</option>
          )}
          {campaigns.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Event
        <select value={node.event} onChange={(event) => onChange({ event: event.target.value })}>
          {['sent', 'delivered', 'read', 'replied', 'failed', 'clicked', 'flow_abandoned'].map((value) => (
            <option key={value} value={value}>
              {value.replaceAll('_', ' ')}
            </option>
          ))}
        </select>
      </label>
      <label>
        Match
        <select value={node.match} onChange={(event) => onChange({ match: event.target.value })}>
          <option value="matched">Has event</option>
          <option value="not_matched">Does not have event</option>
        </select>
      </label>
      <label>
        Within days (optional)
        <input type="number" min={1} max={3650} value={node.withinDays} onChange={(event) => onChange({ withinDays: event.target.value })} />
      </label>
    </>
  );
}

function RuleGroup({ node, depth, campaigns, known, edit, remove, total }) {
  const add = (child) => edit(node.rowId, (current) => ({ ...current, children: [...current.children, child] }));
  return (
    <div className="audienceGroup">
      <div className="audienceGroupHeader">
        <strong>{depth === 1 ? 'Match contacts when' : 'Nested group'}</strong>
        <select
          aria-label="Group operator"
          value={node.operator}
          onChange={(event) => edit(node.rowId, (current) => ({ ...current, operator: event.target.value }))}
        >
          <option value="and">All conditions (AND)</option>
          <option value="or">Any condition (OR)</option>
        </select>
        {depth > 1 && (
          <button type="button" aria-label="Remove group" onClick={remove}>
            <Trash2 size={16} />
          </button>
        )}
      </div>
      <div className="audienceGroupChildren">
        {node.children.map((child) =>
          child.type === 'group' ? (
            <RuleGroup
              key={child.rowId}
              node={child}
              depth={depth + 1}
              campaigns={campaigns}
              known={known}
              edit={edit}
              total={total}
              remove={() =>
                edit(node.rowId, (current) => ({
                  ...current,
                  children: current.children.filter((item) => item.rowId !== child.rowId)
                }))
              }
            />
          ) : (
            <div className="audienceRule" key={child.rowId}>
              <label>
                Condition
                <select value={child.type} onChange={(event) => edit(child.rowId, () => condition(event.target.value))}>
                  {TYPES.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                  {child.type === 'purchase' && <option value="purchase">Purchase</option>}
                </select>
              </label>
              <ConditionFields
                node={child}
                campaigns={campaigns}
                known={known}
                onChange={(values) => edit(child.rowId, (current) => ({ ...current, ...values }))}
              />
              <button
                type="button"
                aria-label="Remove condition"
                title="Remove condition"
                onClick={() =>
                  edit(node.rowId, (current) => ({
                    ...current,
                    children: current.children.filter((item) => item.rowId !== child.rowId)
                  }))
                }
              >
                <Trash2 size={16} />
              </button>
            </div>
          )
        )}
      </div>
      <div className="audienceButtons">
        <button type="button" disabled={node.children.length >= 50 || total >= 100} onClick={() => add(condition())}>
          <Plus size={16} /> Condition
        </button>
        <button
          type="button"
          disabled={depth >= 4 || node.children.length >= 50 || total >= 100}
          onClick={() => add(group('and', [condition()]))}
        >
          <Plus size={16} /> Group
        </button>
      </div>
    </div>
  );
}

export default function AudienceSegmentComposer({ api, postJson, onSaved, initialSegment = null, onCancel }) {
  const editingId = initialSegment?.id || '';
  const [root, setRoot] = useState(() => blankComposer());
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [campaigns, setCampaigns] = useState([]);
  const [known, setKnown] = useState({});
  const [hasMore, setHasMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [previewCount, setPreviewCount] = useState(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const showCampaignFinder = useMemo(() => hasEngagement(root), [root]);

  useEffect(() => {
    if (!initialSegment) {
      setRoot(blankComposer());
      setName('');
      setDescription('');
      setPreviewCount(null);
      setError('');
      return;
    }
    setName(initialSegment.name || '');
    setDescription(initialSegment.description || '');
    setRoot(hydrate(initialSegment.rules?.root || initialSegment.rules));
    setPreviewCount(typeof initialSegment.contactCount === 'number' ? initialSegment.contactCount : null);
    setError('');
  }, [initialSegment]);

  useEffect(() => {
    if (!showCampaignFinder) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      api('/api/segments/campaigns?' + new URLSearchParams({ search, page: String(page) }))
        .then((result) => {
          if (!active) return;
          setCampaigns(result.campaigns || []);
          setHasMore(Boolean(result.hasMore));
          setKnown((current) => ({
            ...current,
            ...Object.fromEntries((result.campaigns || []).map((item) => [item.id, item.name]))
          }));
        })
        .catch((cause) => {
          if (active) setError(cause.message);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [api, search, page, showCampaignFinder]);

  useEffect(() => {
    let active = true;
    setPreviewBusy(true);
    const timer = setTimeout(() => {
      postJson('/api/segments/preview', { rules: { version: 2, root: payload(root) } })
        .then((result) => {
          if (!active) return;
          setPreviewCount(Number(result.contactCount) || 0);
          setError('');
        })
        .catch((cause) => {
          if (!active) return;
          setPreviewCount(null);
          // Incomplete rules while typing are expected — keep soft.
          if (cause.code !== 'SEGMENT_RULES_INVALID') setError(cause.message);
        })
        .finally(() => {
          if (active) setPreviewBusy(false);
        });
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [root, postJson]);

  function edit(id, change) {
    setRoot((current) => updateTree(current, id, change));
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = { name, description, rules: { version: 2, root: payload(root) } };
      const result = editingId
        ? await postJson(`/api/segments/${editingId}`, body, 'PUT')
        : await postJson('/api/segments', body);
      if (!result?.ok && !Array.isArray(result?.segments)) {
        throw Object.assign(new Error(result?.error || 'Segment was not saved.'), { code: result?.code });
      }
      setRoot(blankComposer());
      setName('');
      setDescription('');
      setPreviewCount(null);
      await onSaved(result);
    } catch (cause) {
      setError(cause.message || 'Segment was not saved.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="audienceComposer" onSubmit={save}>
      <fieldset disabled={busy}>
        <legend>{editingId ? 'Edit segment' : 'Create segment'}</legend>
        <p className="audienceIntro">
          Save dynamic filters once, then reuse the matching audience in Broadcasts. Matching contacts update automatically when tags,
          consent, or fields change.
        </p>
        <div className="audienceFields">
          <label>
            Segment name
            <input
              name="name"
              required
              maxLength={255}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Delhi opted-in customers"
            />
          </label>
          <label>
            Description <span className="fieldHint">optional</span>
            <input
              name="description"
              maxLength={2000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Who this audience is for"
            />
          </label>
        </div>
      </fieldset>

      <fieldset disabled={busy}>
        <legend>Audience rules</legend>
        <RuleGroup node={root} depth={1} campaigns={campaigns} known={known} edit={edit} total={countNodes(root)} />
      </fieldset>

      {showCampaignFinder && (
        <fieldset disabled={busy}>
          <legend>Find campaign for engagement rules</legend>
          <p className="audienceIntro">Only needed when a rule uses campaign engagement.</p>
          <div className="audienceFields">
            <label>
              Search campaigns
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                maxLength={120}
                placeholder="Campaign name"
              />
            </label>
            <div className="audienceButtons campaignPager">
              <button type="button" title="Previous campaigns" aria-label="Previous campaigns" disabled={page === 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft size={16} />
              </button>
              <span>Page {page}</span>
              <button type="button" title="Next campaigns" aria-label="Next campaigns" disabled={!hasMore} onClick={() => setPage(page + 1)}>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </fieldset>
      )}

      <div className="audienceMatchPreview" role="status" aria-live="polite">
        <UsersRound size={18} />
        <div>
          <strong>{previewBusy ? 'Counting matches…' : previewCount == null ? 'Add valid rules to preview matches' : `${previewCount} matching contact${previewCount === 1 ? '' : 's'}`}</strong>
          <span>Live count from current Contacts data. Zero is allowed — save still works.</span>
        </div>
      </div>

      {error && (
        <p className="formError" role="alert">
          {error}
        </p>
      )}
      <div className="audienceButtons audienceActions">
        {editingId && onCancel ? (
          <button className="secondaryAction" type="button" disabled={busy} onClick={onCancel}>
            Cancel edit
          </button>
        ) : null}
        <button className="primaryAction" disabled={busy || !name.trim()}>
          <Save size={18} />
          {busy ? 'Saving…' : editingId ? 'Update segment' : 'Save segment'}
        </button>
      </div>
    </form>
  );
}
