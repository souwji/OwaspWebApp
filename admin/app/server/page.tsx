'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { io, Socket } from 'socket.io-client';

interface ServerStatus {
  cpu: number;
  memory: number;
  timestamp: string;
}

export default function Server() {
  const [connected, setConnected] = useState(false);
  const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null);
  const [commandOutput, setCommandOutput] = useState<string[]>([]);
  const [commandInput, setCommandInput] = useState('');
  const [monitoring, setMonitoring] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    
    if (!token) {
      router.push('/');
      return;
    }

    // Connect to WebSocket with authentication token
    const socket = io('https://admin.voorivex.ir/ws', {
      transports: ['websocket', 'polling'],
      auth: {
        token: token,
      },
      query: {
        token: token,
      },
      extraHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('WebSocket connected');
      setConnected(true);
      addOutput('Connected to server');
    });

    socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
      setConnected(false);
      addOutput('Disconnected from server');
    });

    socket.on('response', (data: { msg: string }) => {
      addOutput(data.msg);
    });

    socket.on('server-status', (data: { msg: string }) => {
      // Parse server status message: "Server status: CPU X% | Memory Y%"
      const match = data.msg.match(/CPU\s+(\d+\.?\d*)%\s+\|\s+Memory\s+(\d+\.?\d*)%/);
      if (match) {
        const cpu = parseFloat(match[1]);
        const memory = parseFloat(match[2]);
        setServerStatus({
          cpu,
          memory,
          timestamp: new Date().toLocaleTimeString(),
        });
      }
    });

    socket.on('connect_error', (error: Error) => {
      console.error('WebSocket connection error:', error);
      addOutput('Connection error: ' + error.message);
      setConnected(false);
    });

    socket.on('error', (data: { msg: string }) => {
      console.error('WebSocket error:', data);
      addOutput('Error: ' + data.msg);
      if (data.msg.includes('token') || data.msg.includes('Authentication')) {
        router.push('/');
      }
    });

    // Cleanup on unmount
    return () => {
      socket.disconnect();
    };
  }, [router]);

  const addOutput = (message: string) => {
    setCommandOutput((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${message}`]);
  };

  const sendCommand = (command: string) => {
    if (!socketRef.current || !connected) {
      addOutput('Not connected to server');
      return;
    }

    if (command === 'server-status') {
      setMonitoring(true);
    }

    socketRef.current.emit('command', command);
    setCommandInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (commandInput.trim()) {
      sendCommand(commandInput.trim());
    }
  };

  const getStatusColor = (value: number, type: 'cpu' | 'memory') => {
    if (type === 'cpu') {
      if (value < 50) return 'text-green-600 dark:text-green-400';
      if (value < 80) return 'text-yellow-600 dark:text-yellow-400';
      return 'text-red-600 dark:text-red-400';
    } else {
      if (value < 60) return 'text-green-600 dark:text-green-400';
      if (value < 85) return 'text-yellow-600 dark:text-yellow-400';
      return 'text-red-600 dark:text-red-400';
    }
  };

  const getStatusBgColor = (value: number, type: 'cpu' | 'memory') => {
    if (type === 'cpu') {
      if (value < 50) return 'bg-green-100 dark:bg-green-900/30';
      if (value < 80) return 'bg-yellow-100 dark:bg-yellow-900/30';
      return 'bg-red-100 dark:bg-red-900/30';
    } else {
      if (value < 60) return 'bg-green-100 dark:bg-green-900/30';
      if (value < 85) return 'bg-yellow-100 dark:bg-yellow-900/30';
      return 'bg-red-100 dark:bg-red-900/30';
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black py-8 px-4">
      <main className="w-full max-w-6xl rounded-lg bg-white p-8 shadow-lg dark:bg-zinc-900">
        <div className="mb-6">
          <Link
            href="/panel"
            className="inline-flex items-center px-4 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-sm font-medium"
          >
            ← Back to Panel
          </Link>
        </div>

        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-semibold text-black dark:text-zinc-50">
            Server Dashboard
          </h1>
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className="text-sm text-zinc-600 dark:text-zinc-400">
              {connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>

        {/* Server Status Cards */}
        {serverStatus && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className={`rounded-lg p-6 ${getStatusBgColor(serverStatus.cpu, 'cpu')}`}>
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-semibold text-zinc-700 dark:text-zinc-300">CPU Usage</h3>
                <span className={`text-2xl font-bold ${getStatusColor(serverStatus.cpu, 'cpu')}`}>
                  {serverStatus.cpu.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-zinc-200 dark:bg-zinc-700 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all ${
                    serverStatus.cpu < 50
                      ? 'bg-green-500'
                      : serverStatus.cpu < 80
                      ? 'bg-yellow-500'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.min(serverStatus.cpu, 100)}%` }}
                ></div>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
                Last updated: {serverStatus.timestamp}
              </p>
            </div>

            <div className={`rounded-lg p-6 ${getStatusBgColor(serverStatus.memory, 'memory')}`}>
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-semibold text-zinc-700 dark:text-zinc-300">Memory Usage</h3>
                <span className={`text-2xl font-bold ${getStatusColor(serverStatus.memory, 'memory')}`}>
                  {serverStatus.memory.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-zinc-200 dark:bg-zinc-700 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all ${
                    serverStatus.memory < 60
                      ? 'bg-green-500'
                      : serverStatus.memory < 85
                      ? 'bg-yellow-500'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.min(serverStatus.memory, 100)}%` }}
                ></div>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
                Last updated: {serverStatus.timestamp}
              </p>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">Quick Actions</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => sendCommand('help')}
              disabled={!connected}
              className="px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Help
            </button>
            <button
              type="button"
              onClick={() => sendCommand('ping')}
              disabled={!connected}
              className="px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Ping Test
            </button>
            <button
              type="button"
              onClick={() => sendCommand('memory')}
              disabled={!connected}
              className="px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Get Memory
            </button>
            <button
              type="button"
              onClick={() => sendCommand('whoami')}
              disabled={!connected}
              className="px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Who Am I
            </button>
            <button
              type="button"
              onClick={() => {
                sendCommand('server-status');
                setMonitoring(true);
              }}
              disabled={!connected || monitoring}
              className="px-4 py-2 rounded-md bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {monitoring ? 'Monitoring...' : 'Start Monitoring'}
            </button>
          </div>
        </div>

        {/* Command Input */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">Command Terminal</h2>
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder="Enter command (help, ping, memory, server-status, whoami)"
              disabled={!connected}
              className="flex-1 px-4 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!connected || !commandInput.trim()}
              className="px-6 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Send
            </button>
          </form>
        </div>

        {/* Command Output */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">Output</h2>
          <div className="bg-zinc-900 text-green-400 p-4 rounded-md font-mono text-sm h-64 overflow-y-auto">
            {commandOutput.length === 0 ? (
              <div className="text-zinc-500">No output yet. Connect to server and run commands.</div>
            ) : (
              commandOutput.map((output, index) => (
                <div key={index} className="mb-1">
                  {output}
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
