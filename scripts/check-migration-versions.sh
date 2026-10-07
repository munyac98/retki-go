#!/bin/sh
set -eu

duplicates=$(
	find internal/migrations -type f -name '[0-9][0-9][0-9][0-9][0-9]_*.sql' -exec basename {} \; |
		cut -d_ -f1 |
		sort |
		uniq -d
)

if [ -n "$duplicates" ]; then
	echo "duplicate migration versions: $duplicates" >&2
	exit 1
fi
