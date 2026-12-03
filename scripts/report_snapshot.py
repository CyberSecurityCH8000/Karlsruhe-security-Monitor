"""Keep successful source retrieval dates separate from failed check dates."""
def build_snapshot(items, sources, previous, checked_at):
    result, checks, states = [], {}, dict(sources)
    for category in ('polizei', 'verkehr'):
        prior_check = previous.get('sourceChecks', {}).get(category, {})
        last_success = prior_check.get('lastSuccessfulAt')
        if not last_success and previous.get('sources', {}).get(category) == 'ok':
            last_success = previous.get('updated_at')
        ok = sources.get(category) == 'ok'
        if ok:
            rows = [dict(x, retrievedAt=checked_at, stale=False) for x in items if x.get('category') == category]
            last_success = checked_at
        else:
            rows = [dict(x, stale=True, retrievedAt=x.get('retrievedAt') or last_success)
                    for x in previous.get('items', []) if x.get('category') == category][:35]
            states[category] = 'stale' if rows else 'error'
        result.extend(rows)
        checks[category] = {'ok': ok, 'checkedAt': checked_at, 'lastSuccessfulAt': last_success}
    if not result and not any(x['ok'] for x in checks.values()):
        raise ValueError('No validated source available; preserving previous snapshot')
    return {'updated_at': checked_at, 'sources': states, 'sourceChecks': checks, 'items': result}
