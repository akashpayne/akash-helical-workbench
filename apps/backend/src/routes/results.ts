import { Hono } from 'hono';
import { readFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import { RESULTS_DIR } from '../constants';

const results = new Hono();

/**
 * Download results file for a specific job
 * GET /api/results/:jobId/:filename
 */
results.get('/:jobId/:filename', async (c) => {
  const jobId = c.req.param('jobId');
  const filename = c.req.param('filename');

  // Validate path components to prevent directory traversal
  if (jobId.includes('..') || filename.includes('..')) {
    return c.json({ error: 'Invalid path' }, 400);
  }

  const filePath = join(RESULTS_DIR, jobId, filename);

  if (!existsSync(filePath)) {
    return c.json({ error: 'Results file not found' }, 404);
  }

  try {
    const content = await readFile(filePath);
    
    // Set headers for download
    c.header('Content-Type', 'application/json');
    c.header('Content-Disposition', `attachment; filename="${filename}"`);
    
    return c.body(content);
  } catch (error) {
    console.error('Error reading results file:', error);
    return c.json({ error: 'Failed to read results file' }, 500);
  }
});

/**
 * Get results content (for viewing in-app)
 * GET /api/results/:jobId/:filename/view
 */
results.get('/:jobId/:filename/view', async (c) => {
  const jobId = c.req.param('jobId');
  const filename = c.req.param('filename');

  // Validate path components to prevent directory traversal
  if (jobId.includes('..') || filename.includes('..')) {
    return c.json({ error: 'Invalid path' }, 400);
  }

  const filePath = join(RESULTS_DIR, jobId, filename);

  if (!existsSync(filePath)) {
    return c.json({ error: 'Results file not found' }, 404);
  }

  try {
    const content = await readFile(filePath, 'utf-8');
    return c.json(JSON.parse(content));
  } catch (error) {
    console.error('Error reading results file:', error);
    return c.json({ error: 'Failed to read results file' }, 500);
  }
});

export default results;
