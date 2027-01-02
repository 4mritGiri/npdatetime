#!/bin/bash
# The same as: python3 update_version.py <version>
exec python3 "$(dirname "$0")/update_version.py" "$@"
