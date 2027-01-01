package xrayconfig

import "strings"

// ReverseClients returns static VLESS clients used by Xray's reverse proxy.
// Regular panel users are injected separately when the runtime config is built.
func ReverseClients(value any) []any {
	clients := listOfMaps(value)
	result := make([]any, 0, len(clients))
	for _, client := range clients {
		reverse := mapValue(client["reverse"])
		if strings.TrimSpace(stringValue(reverse["tag"])) == "" {
			continue
		}
		result = append(result, deepCopyMap(client))
	}
	return result
}

func normalizeReverse(config map[string]any) {
	reverseCfg := mapValue(config["reverse"])
	if len(reverseCfg) == 0 {
		delete(config, "reverse")
		return
	}

	normalizeEntries := func(value any) []any {
		entries := listOfMaps(value)
		result := make([]any, 0, len(entries))
		for _, entry := range entries {
			tag := strings.TrimSpace(stringValue(entry["tag"]))
			domain := strings.TrimSpace(stringValue(entry["domain"]))
			if tag == "" || domain == "" {
				continue
			}
			item := deepCopyMap(entry)
			item["tag"] = tag
			item["domain"] = domain
			result = append(result, item)
		}
		return result
	}

	next := map[string]any{}
	if bridges := normalizeEntries(reverseCfg["bridges"]); len(bridges) > 0 {
		next["bridges"] = bridges
	}
	if portals := normalizeEntries(reverseCfg["portals"]); len(portals) > 0 {
		next["portals"] = portals
	}
	if len(next) == 0 {
		delete(config, "reverse")
		return
	}
	config["reverse"] = next
}
