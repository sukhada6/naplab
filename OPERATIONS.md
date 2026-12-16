# Disposable cloud lab checklist

This is an untested integration path for a single trusted operator. Start with an empty test project, an expendable repository and independent billing alerts. Keep LIVE off until all checks succeed. The simulator needs none of these services.

## Prepare storage and a private machine image

1. Create a dedicated Hetzner volume in the server location. Prepare a filesystem once on a staging host. Mount by stable filesystem UUID at /srv/naplab. Bind /srv/naplab/incus to /var/lib/incus at boot. Require both mounts before starting Incus. Never format on wake.
2. Install Node 24, Incus, curl, restic, Tailscale and systemd. Initialize Incus with a directory pool on that volume. Configure a managed bridge and unprivileged containers with resource limits. Block guest access to host metadata, management endpoints and other guests. Keep the machine dedicated to this lab.
3. Prepare local image alias nap-base with Git, Claude Code, timeout and user coder. Configure per-workspace Git and Claude authentication through a restricted credential broker or manual login. A fork copies home directories, including stored credentials. Do not bake reusable credentials into a public image. Enable automatic start for persistent rooms and verify a reboot restores them.
4. Use a firewall with no public inbound rules. Bind administrative SSH to the tailnet and limit it with tailnet grants. Arrange fresh Tailscale enrollment on boot through your provisioning system. Never clone a running node identity. Use a dedicated Tailscale exit node with a fixed public egress IP for the MCP client.
5. Copy host and src into /opt/naplab. Install host/naplab.service as a systemd unit. Provide /etc/naplab.env at boot from private secret storage, readable only by root. The snapshot must already contain your boot integration. The Worker attaches the disk and does not inject secrets. Test the service and mounts before capturing the clean OS snapshot.

## Runtime configuration

| Location | Values |
| --- | --- |
| Worker secrets | HCLOUD_TOKEN, HOST_TOKEN, CONTROL_TOKEN |
| Worker settings | LAB_ID, LOCATION, SERVER_TYPE, VOLUME_ID, FIREWALL_ID, SNAPSHOT_ID, EXIT_IP, HOUR_MICRO_USD, FIXED_MICRO_USD, LIVE |
| Host environment | HOST_TOKEN, WORKER_URL, REPO_URL, RESTIC_REPOSITORY, RESTIC_PASSWORD_FILE, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_DEFAULT_REGION |
| MCP bridge | WORKER_URL, CONTROL_TOKEN, NAPLAB_LIVE |

Use distinct random host and control secrets of at least 32 characters. Set WORKER_URL to the HTTPS Worker root. Use an operator-controlled Git URL without embedded secrets. Provide rate estimates as positive integer millionths of USD per started server hour and per day of fixed expenses. Include taxes, IP and persistent storage estimates. Configure provider spending alerts independently.

Use Wrangler secret storage for Worker secrets. Set nonsecret values in a private deployment configuration based on wrangler.jsonc. Deploy disabled first. Enable LIVE=yes only in a supervised test and NAPLAB_LIVE=yes on the client only when ready to incur charges. Check the cloud console after every experiment. Disabling the Worker stops orchestration and does not shut down a running host.

## Backup and recovery

Use a private R2 bucket with a scoped S3 credential, AWS_DEFAULT_REGION=auto and RESTIC_REPOSITORY=s3:https://ACCOUNT.r2.cloudflarestorage.com/BUCKET. Keep the restic password outside the backed-up volume with a separate recovery copy. Initialize a fresh repository once with `restic init`. Verify `restic snapshots` and `restic check`. Restore to an empty staging directory with `restic restore latest --target /mnt/recovery`. Verify files and branch history on an isolated machine before switching disks. Set and test your own retention policy.

## Boundaries to validate before real use

- Only administrative access is intended for Tailscale. Worker endpoints are public HTTPS with bearer authentication. The client route also checks exit IP. IP filtering alone cannot prove tailnet identity. The host polls outbound.
- Backups run when an hour has elapsed and the host has a quiet window, plus before release. They pause running rooms. Continuous work can delay them. Failed drain or boot can leave paid compute running. Inspect systemd logs and the provider console. Preserve the disk during recovery.
- The two-dollar UTC ledger governs estimated admissions. It cannot enforce a provider billing ceiling, account for external usage or halt fees while teardown is blocked.
- Jobs use expiring leases. A lost acknowledgement or very slow operation can cause replay. Inspect failed creations manually. The Git guard checks the configured checkout, worktrees, stashes, tags and branches against origin. It cannot protect unrelated files, concurrent external edits or malicious guests. Stop manual edits before deletion. Use trusted repositories only.
- Validate a create, a dirty fork, a blocked deletion, a backup restore and a complete sleep/wake cycle on expendable data. Record actual timings and billing before claiming performance figures.
