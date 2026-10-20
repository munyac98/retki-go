#!/usr/bin/env python3
"""Operator-run PostgreSQL backup and disposable restore drill. No credentials in argv/logs."""
import argparse
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import parse_qs, unquote, urlsplit

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('action', choices=['backup', 'restore-check'])
parser.add_argument('archive', type=Path)
parser.add_argument('--container', help='Optional existing PostgreSQL Docker container')
parser.add_argument('--database', help='Disposable restore target; must start with retki_restore_')
args = parser.parse_args()

try:
    url = urlsplit(os.environ.get('DATABASE_URL', ''))
    if url.scheme not in ('postgres', 'postgresql') or not url.hostname or not url.path.strip('/'):
        raise ValueError('Set DATABASE_URL to the PostgreSQL connection URI.')
    env = dict(os.environ, PGHOST=url.hostname, PGPORT=str(url.port or 5432),
               PGUSER=unquote(url.username or ''), PGPASSWORD=unquote(url.password or ''),
               PGDATABASE=unquote(url.path.lstrip('/')), PGCONNECT_TIMEOUT='10')
    allowed = {'sslmode': 'PGSSLMODE', 'sslrootcert': 'PGSSLROOTCERT',
               'sslcert': 'PGSSLCERT', 'sslkey': 'PGSSLKEY', 'channel_binding': 'PGCHANNELBINDING'}
    for key, values in parse_qs(url.query).items():
        if key not in allowed:
            raise ValueError('Unsupported connection option; use libpq PG* environment settings instead.')
        env[allowed[key]] = values[-1]
    def run(tool, *options, stdin=None, stdout=None):
        command = [tool, *options]
        if args.container:
            forwarded = [item for key in env if key.startswith('PG') for item in ('-e', key)]
            command = ['docker', 'exec', '-i', *forwarded, args.container, *command]
        result = subprocess.run(command, env=env, stdin=stdin, stdout=stdout or subprocess.PIPE,
                                stderr=subprocess.PIPE, timeout=1800)
        if result.returncode:
            # Provider/tool errors can include connection strings: keep them private.
            raise RuntimeError(f'{tool} failed (exit {result.returncode}); check connectivity, permissions and tool versions.')
        return result.stdout
    if args.action == 'backup':
        fd = os.open(args.archive, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        try:
            with os.fdopen(fd, 'wb') as archive:
                run('pg_dump', '--format=custom', '--no-owner', '--no-acl', stdout=archive)
                archive.flush()
                os.fsync(archive.fileno())
        except BaseException:
            args.archive.unlink(missing_ok=True)
            raise
        print(f'Backup complete: {args.archive} ({args.archive.stat().st_size} bytes, permissions 0600).')
    else:
        if not args.database or not re.fullmatch(r'retki_restore_[a-z0-9_]{1,40}', args.database):
            raise ValueError('Restore checks require --database retki_restore_NAME; existing databases are never overwritten.')
        if args.archive.stat().st_mode & 0o077:
            raise ValueError('Backup permissions must be private (chmod 600).')
        # createdb refuses an existing target. Drop only the database this invocation created.
        run('createdb', '--template=template0', args.database)
        try:
            env['PGDATABASE'] = args.database
            with args.archive.open('rb') as archive:
                run('pg_restore', '--exit-on-error', '--single-transaction', '--no-owner', '--no-acl',
                    '--dbname', args.database, stdin=archive)
            result = run('psql', '-X', '-v', 'ON_ERROR_STOP=1', '-Atc',
                         "SELECT 'tables='||count(*) FROM pg_tables WHERE schemaname='public'; "
                         "SELECT 'migration='||max(version_id) FROM goose_db_version WHERE is_applied;")
            print('Restore verified: ' + result.decode().strip().replace('\n', ', '))
        finally:
            env['PGDATABASE'] = 'postgres'
            run('dropdb', args.database)
            print('Disposable restore database removed.')
except (OSError, ValueError, RuntimeError, subprocess.TimeoutExpired) as error:
    print(str(error) if not isinstance(error, OSError) else 'File/tool operation failed; verify paths and PostgreSQL tools.', file=sys.stderr)
    sys.exit(1)
