"""Exercise the real CLI with a POSIX pseudo-terminal; no extra packages."""
import errno
import fcntl
import os
import pty
import select
import signal
import struct
import subprocess
import termios
import time


def receive(fd, timeout=3):
    data = b""
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if not select.select([fd], [], [], max(0, deadline - time.monotonic()))[0]:
            break
        try:
            chunk = os.read(fd, 65536)
        except OSError as error:
            if error.errno == errno.EIO:
                break
            raise
        if not chunk:
            break
        data += chunk
        if b"\x1b[J" in data:
            break
    return data


def run(exit_action, controls=False):
    master, slave = pty.openpty()
    fcntl.ioctl(slave, termios.TIOCSWINSZ, struct.pack('HHHH', 24, 80, 0, 0))
    original = termios.tcgetattr(slave)
    # Use npm for keyboard exits; signal tests target Node directly.
    command = ['npm', 'start', '--silent'] if isinstance(exit_action, bytes) else ['node', 'src/index.js']
    process = subprocess.Popen(command, stdin=slave, stdout=slave, stderr=slave,
                               start_new_session=True)
    try:
        initial = receive(master)
        assert b'Playing' in initial, initial
        assert b'\x1b[?1049h' in initial and b'\x1b[?25l' in initial
        assert not termios.tcgetattr(slave)[3] & termios.ICANON
        if controls:
            # All movement aliases must cause a redraw from a fresh spawn.
            for key in [b'a', b'd', b'\x1b[D', b'\x1b[C', b'w', b'\x1b[A', b's', b'\x1b[B', b' ']:
                os.write(master, key)
                assert b'\x1b[J' in receive(master), key
            os.write(master, b'p')
            assert b'PAUSED' in receive(master)
            os.write(master, b'adws ')
            assert receive(master, 1.0) == b'', 'paused game accepted actions or gravity'
            os.write(master, b'p')
            assert b'Playing' in receive(master)
            assert b'\x1b[J' in receive(master, 1.5), 'gravity did not resume'
            os.write(master, b'r')
            restarted = receive(master)
            assert b'Score: 0' in restarted and b'Lines: 0' in restarted
            assert b'Level: 1' in restarted and b'Playing' in restarted
        if isinstance(exit_action, bytes):
            os.write(master, exit_action)
        else:
            process.send_signal(exit_action)
        # Drain until exit so the terminal cannot block on a full output buffer.
        tail = b''
        deadline = time.monotonic() + 3
        while time.monotonic() < deadline:
            tail += receive(master, 0.05)
            if process.poll() is not None:
                tail += receive(master, 0.05)
                break
        assert process.wait(timeout=1) == 0, tail
        assert b'\x1b[?25h\x1b[?1049l' in tail, tail
        assert termios.tcgetattr(slave) == original, 'terminal settings not restored'
    finally:
        if process.poll() is None:
            os.killpg(process.pid, signal.SIGKILL)
            process.wait()
        os.close(master)
        os.close(slave)


run(b'q', controls=True)
run(b'\x03')
for exit_signal in [signal.SIGINT, signal.SIGTERM, signal.SIGHUP]:
    run(exit_signal)
print('PTY smoke tests passed: controls, pause/resume, gravity, restart, Q, Ctrl-C, signals, restoration')
