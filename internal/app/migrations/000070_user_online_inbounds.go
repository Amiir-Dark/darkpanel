package migrations

import (
	"context"
	"database/sql"

	"github.com/pressly/goose/v3"
)

func init() {
	goose.AddNamedMigrationContext("000070_user_online_inbounds.go", up000070UserOnlineInbounds, emptyDown)
}

func up000070UserOnlineInbounds(ctx context.Context, tx *sql.Tx) error {
	dialect := activeDialect()
	if err := createTable(ctx, tx, dialect, "user_online_inbounds", `
CREATE TABLE user_online_inbounds (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	node_id INTEGER NOT NULL,
	user_id INTEGER NOT NULL,
	inbound_tag VARCHAR(256) NOT NULL,
	last_seen_at DATETIME NOT NULL,
	UNIQUE(node_id, user_id, inbound_tag)
)`, `
CREATE TABLE user_online_inbounds (
	id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
	node_id BIGINT NOT NULL,
	user_id BIGINT NOT NULL,
	inbound_tag VARCHAR(256) NOT NULL,
	last_seen_at DATETIME(6) NOT NULL,
	UNIQUE KEY uq_user_online_inbounds_node_user_tag (node_id, user_id, inbound_tag)
)`); err != nil {
		return err
	}
	for _, item := range []struct {
		name    string
		columns []string
	}{
		{"ix_user_online_inbounds_user_seen", []string{"user_id", "last_seen_at"}},
		{"ix_user_online_inbounds_node_seen", []string{"node_id", "last_seen_at"}},
	} {
		if err := createIndex(ctx, tx, dialect, "user_online_inbounds", item.name, item.columns, false); err != nil {
			return err
		}
	}
	return nil
}
