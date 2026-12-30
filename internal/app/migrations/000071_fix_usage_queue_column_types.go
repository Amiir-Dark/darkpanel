package migrations

import (
	"context"
	"database/sql"
	"fmt"
	"strings"

	"github.com/pressly/goose/v3"
)

func init() {
	goose.AddNamedMigrationContext("000071_fix_usage_queue_column_types.go", up000071FixUsageQueueColumnTypes, emptyDown)
}

func up000071FixUsageQueueColumnTypes(ctx context.Context, tx *sql.Tx) error {
	dialect := activeDialect()
	if dialect != "mysql" && dialect != "mariadb" {
		return nil
	}
	fixes := []struct {
		table     string
		column    string
		wantType  string
		columnDef string
	}{
		{"node_usage_user_queue", "batch_id", "varchar", "VARCHAR(96) NOT NULL"},
		{"node_usage_user_queue", "used_traffic", "bigint", "BIGINT NOT NULL DEFAULT 0"},
		{"node_usage_outbound_queue", "batch_id", "varchar", "VARCHAR(96) NOT NULL"},
		{"node_usage_outbound_queue", "uplink", "bigint", "BIGINT NOT NULL DEFAULT 0"},
		{"node_usage_outbound_queue", "downlink", "bigint", "BIGINT NOT NULL DEFAULT 0"},
		{"node_usage_outbound_queue", "inbound_uplink", "bigint", "BIGINT NOT NULL DEFAULT 0"},
		{"node_usage_outbound_queue", "inbound_downlink", "bigint", "BIGINT NOT NULL DEFAULT 0"},
	}
	for _, fix := range fixes {
		exists, err := HasTable(ctx, tx, dialect, fix.table)
		if err != nil {
			return err
		}
		if !exists {
			continue
		}
		var dataType string
		err = tx.QueryRowContext(ctx, `
SELECT LOWER(DATA_TYPE)
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?
LIMIT 1`, fix.table, fix.column).Scan(&dataType)
		if err == sql.ErrNoRows {
			continue
		}
		if err != nil {
			return err
		}
		if strings.ToLower(strings.TrimSpace(dataType)) == fix.wantType {
			continue
		}
		query := fmt.Sprintf("ALTER TABLE `%s` MODIFY COLUMN `%s` %s", fix.table, fix.column, fix.columnDef)
		if _, err := tx.ExecContext(ctx, query); err != nil {
			return err
		}
	}
	return nil
}
