import assert from 'node:assert/strict';
import { syncClient } from '../js/components/client-session.js';
import { services, installation } from './client.mjs';

export async function connectFixture(cluster = installation.id) {
  const client = installation.client;
  const response = () =>
    Response.json({
      id: 'test-installation',
      cluster,
      client,
      authenticated: true,
      role: 'partner',
      status: 'approved',
      expires: Date.now() + 60000,
      availability: 'available',
      services: Object.fromEntries(Object.keys(services).map(key => [key, true])),
    });
  assert.equal(await syncClient(false, cluster, undefined, response, client), 'connected');
}
