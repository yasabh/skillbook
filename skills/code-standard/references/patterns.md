# Design patterns

Read when code needs structure: a growing `if` chain, routes, a second outside system,
a shared rule, a new module. MUST/NEVER = hard rule; SHOULD = default.

- A pattern MUST remove a concept, a copy or a class of bug. Adds names or files only →
  drop it (`SKILL.md` §2: prefer not writing code).
- Name the pattern in a one-line comment where it starts (`# lookup table: kind → parser`),
  so the next reader knows the shape without decoding it.
- Names say the domain (`blockedTitle`, not `getText`), so a reader, human or AI, finds
  the right place to change.
- The idea is the same in Python, JS and Go; the stack's reference shows the syntax.

## Use

S = security, M = maintenance, P = performance; rows in that priority.

| Need                       | Pattern                | For   | Gives                              |
| -------------------------- | ---------------------- | ----- | ---------------------------------- |
| Every request checked      | Single gate            | S     | no route skips the check           |
| Requests to handlers       | Route table            | S M P | unlisted path refused; one place   |
| Bad or edge input          | Guard clause           | S M   | refused before the logic           |
| An outside system          | Adapter module         | S M   | auth, timeout, errors in one place |
| A record passed around     | Immutable value        | S M   | no change behind your back         |
| One list drives the nav    | Registry               | S M   | nothing reachable but unlisted     |
| Behaviour by name or kind  | Lookup table           | S M   | unknown key fails; 1 line per case |
| Rules that need tests      | Pure core, I/O at edge | M     | tests without network or browser   |
| UI follows data            | Observer (`js.md`)     | M     | render can't be forgotten          |
| Swap a part in tests or OS | Small interface / file | M P   | no `if os ==` spread around        |
| Large input, small machine | Streaming pipeline     | P     | flat memory on a Pi                |

**Single gate**: one function, `gate.allows(user, role)`, decides access on **every**
request, not only the first. Anything not allowed is refused. Handlers NEVER repeat or
skip it.

```python
# ❌ each handler checks on its own; the next new route forgets it
# ✅ single gate: one check before every handler, deny by default
def handle(req: Request) -> Response:
    route = ROUTES.get((req.method, req.path))
    if route is None or not gate.allows(req.user, route.role):
        return deny(req)
    return route.run(req)
```

**Route table**: one map `"METHOD /path"` → `{ run, role }`; the gate reads it before
any handler runs, so a path not in the map is refused. A path parameter is parsed in
the handler and checked against an allow-list or a strict pattern. NEVER a router
library for a few routes. Go: `http.ServeMux` patterns (`GET /api/tv/{id}`, Go 1.22+)
wrapped in one gate middleware.

```js
// route table: the gate refuses anything not listed
const ROUTES = new Map([
  ["GET /api/tvs", { run: listTvs, role: "user" }],
  ["POST /api/cast", { run: cast, role: "admin" }],
]);
const route = ROUTES.get(`${req.method} ${url.pathname}`);
if (!route || !gate.allows(req.user, route.role)) return deny(res);
return route.run(req, res);
```

**Guard clause**: check input, access and empty cases at the top and return or raise
early; the rule below runs only on good input, without nesting. A failed check refuses
(fail closed).

**Adapter module**: one module per outside system (`loki_client`, `radius`). It owns
the address, credentials, timeout and error mapping; the rest of the code calls its
functions, NEVER the raw client. Tests replace this module only.

```js
// ❌ fetch to the TV copied into five files, no timeout
// ✅ adapter: lib/tv.js owns the address, timeout and errors
export async function tvStatus(tv) {
  const res = await fetch(tvUrl(tv, "/status"), { signal: AbortSignal.timeout(3000) });
  if (!res.ok) throw new Error(`tv ${tv.name}: HTTP ${res.status}`);
  return res.json();
}
```

**Immutable value**: Python `@dataclass(frozen=True)` or `NamedTuple`; JS a new object
(`{ ...a, ...b }`), `Object.freeze` for constant tables; Go a struct passed by value.
All three are shallow: a list or map inside is still shared, so copy it too or keep it
a tuple / frozen.

**Registry**: one exported list of entries (`{ id, path, name, … }`); menu, titles and
the route table are built from it. A comment above it says what one entry holds and
how to add one.

**Lookup table**: a map fixed in the code, from a name or kind to a function or value,
replaces an `if/elif` or `switch` chain. A key not in the map fails loudly; NEVER a
fallback handler. Adding a case is one line.

```python
# ❌ an unknown kind silently uses the wrong parser
parse = PARSERS.get(feed["parser"], parse_plain)
# ✅ lookup table: a typo in config fails at start-up, not in the data
parse = PARSERS[feed["parser"]]   # KeyError names the bad key
```

```js
// ❌ an unknown kind silently gets "Drop"
const label = kind === "domain" ? "NXDOMAIN" : "Drop";
// ✅ lookup table: kind → label; an unknown kind fails loudly
const LABEL = Object.freeze({ ip: "Drop", domain: "NXDOMAIN" });
if (!Object.hasOwn(LABEL, kind)) throw new Error(`unknown kind: ${kind}`);
const label = LABEL[kind];
```

**Pure core, I/O at the edge**: rules are functions of their input (no DB, network,
clock, DOM); handlers read, call the rule, write. The JS split in `js.md`
(`state.js` → `data.js`) and Python's "handler parses, calls one function, sends"
(`python.md`) are this pattern.

**Observer**: the house `createStore` (`js.md`); `subscribe` returns its unsubscribe
function, and a subscriber that can outlive its part of the page calls it. Subscribers
stay fast: they run one after another, so a slow one delays the rest.

**Small interface / file per platform**: Go: the interface lives in the package that
uses it, the implementing package returns a concrete type; NEVER define an interface
before a second real use (a test fake counts). OS code: `x_windows.go` (the suffix is
enough) and `x_other.go` with `//go:build !windows`. Python: pass one `@dataclass` of
callables (`python.md`).

```go
// ❌ package wgkey exports a KeyStore interface with one implementation, "for mocking"
// ✅ package tunnel declares only the method it calls; wgkey returns its concrete type
type keyLoader interface {
	Load(name string) ([]byte, error)
}

func Up(keys keyLoader) error { /* ... */ }
```

**Streaming pipeline**: generators (`yield`) / async iterators read, parse and filter
one item at a time; each step is a small function. SHOULD NOT load a whole file or feed
to filter it, unless its format needs it (an archive, one JSON document).

## Avoid

Use one of these only when the repo already does (the repo's way wins).

| Pattern                              | Instead                                   |
| ------------------------------------ | ----------------------------------------- |
| Class hierarchy for reuse            | functions + composition                   |
| Singleton class                      | module-level state (one instance already) |
| Factory built in one place only      | a plain constructor or object literal     |
| Abstract factory                     | a lookup table of constructors            |
| Repository + service + controller    | handler → one function → one store module |
| DI container, plugin loader, bus     | pass the dependency in; call directly     |
| Mediator for two parts               | a direct call                             |
| Splitting a file before it is big    | one sectioned file (`js.md` ~300 lines)   |
| Own decorators or metaclasses        | a plain call the reader can follow        |
| Generic `utils` / `helpers` module   | the module that owns the job              |

## Security by design

- **Deny by default**: access and input go through allow-lists (routes, fields, file
  paths, sort columns, hosts), NEVER block-lists. A blocklist the app serves as data is
  a feature, not this rule.
- **Fail closed**: an error inside a check refuses; NEVER grants.
- **Validate at each boundary** into a typed value; the code behind it trusts the type.
- **Least privilege**: each service its own user, token and DB rights; read-only where
  it only reads.
- **Keep it simple** (economy of mechanism): one way to do a risky thing; one SQL
  helper with bound parameters, one `esc()`, one `api()`, one gate. A second way is a
  second place to forget a check.
- **Defense in depth**: the page checks for comfort, the server checks again, the
  proxy limits too; one failed layer is not a breach.
- **Separate privilege levels**: admin and user paths don't share a session store,
  temp dir or cache keys.
- **Reuse tested parts**: the platform and the house library before new code; a new
  dependency only when stated and pinned (`update-deps`).

## Based on (copied, not linked; don't fetch these while using the skill)

OWASP Developer Guide (Security principles), Go Code Review Comments (Interfaces),
read 2026-11-20.
