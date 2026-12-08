#!/usr/bin/env bash
# Script backup otomatis database MySQL Warung POS.
# Simpan file kredensial di ~/.my.cnf (chmod 600) agar password tidak muncul di proses/cron.
set -euo pipefail

BACKUP_DIR="/var/backups/warung-pos"
DB_NAME="warung_pos"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"
mysqldump --single-transaction --routines --triggers "${DB_NAME}" | gzip > "${BACKUP_FILE}"

# Hapus backup yang lebih lama dari 7 hari
find "${BACKUP_DIR}" -type f -name "*.sql.gz" -mtime +7 -delete

echo "Backup berhasil: ${BACKUP_FILE}"
