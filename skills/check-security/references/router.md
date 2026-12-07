# Router and firewall rules (RouterOS, nftables)

- A rule meant for every internal client (DNS redirect, egress block, filter) MUST name
  an interface list of all internal networks (LAN, VPN, VLANs, guest), never one
  interface: a network added later bypasses it silently. Adding a network: add it to
  that list.
- Redirecting DNS to the router: first accept port 53 on input from the same list, above
  the "drop not-LAN" rule; only then widen the redirect, or the newly covered networks
  lose DNS.
- Verify from each network: ask an outside resolver for a blocked name
  (`Resolve-DnsName <name> -Server 8.8.8.8`); the answer must be the router's block
  answer, not the real address.
- Router changes: the user runs them one step per message; print or export the rule
  after each step.
- User Manager RADIUS: send Message-Authenticator and allow PAP in the group; no reply
  at all → turn on the `manager` log topic, the only place the cause shows.
