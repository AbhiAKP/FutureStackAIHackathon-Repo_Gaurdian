// MCP Gateway Implementation
// This file implements the MCP Gateway that orchestrates communication
// between the backend and MCP servers (security analyzer, patch generator)

const express = require('express');
const cors = require('cors');
const yaml = require('yaml');
const fs = require('fs');
const path = require('path');
const http = require('http');
const axios = require('axios');

// Load configuration
const configPath = path.join(__dirname, 'config.yaml');
const config = yaml.parse(fs.readFileSync(configPath, 'utf8'));

// Create Express app
const app = express();

// Enable CORS
app.use(cors({
  origin: config.api.cors.allowedOrigins
}));

// Parse JSON bodies
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Route to run tools on MCP servers
app.post('/tools/:serverId/:toolName', async (req, res) => {
  try {
    const { serverId, toolName } = req.params;
    const { body } = req;
    
    // Find the server configuration
    const server = config.servers.find(s => s.id === serverId);
    if (!server) {
      return res.status(404).json({ 
        error: 'Server Not Found', 
        message: `MCP server with id '${serverId}' not found` 
      });
    }
    
    // Get the server endpoint
    const endpoint = server.endpoints[0];
    if (!endpoint || !endpoint.url) {
      return res.status(500).json({ 
        error: 'Invalid Configuration', 
        message: `No endpoint URL configured for server '${serverId}'` 
      });
    }
    
    // Forward the request to the MCP server
    const response = await axios.post(
      `${endpoint.url}/${toolName}`,
      body,
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );
    
    res.json(response.data);
  } catch (error) {
    console.error('MCP Gateway Error:', error.message);
    if (error.response) {
      res.status(error.response.status).json({ 
        error: 'MCP Server Error', 
        message: error.response.data || error.message 
      });
    } else {
      res.status(500).json({ 
        error: 'Internal Server Error', 
        message: error.message 
      });
    }
  }
});

// Route to get resources from MCP servers
app.get('/resources/:serverId/:resourceName', async (req, res) => {
  try {
    const { serverId, resourceName } = req.params;
    const { query } = req;
    
    // Find the server configuration
    const server = config.servers.find(s => s.id === serverId);
    if (!server) {
      return res.status(404).json({ 
        error: 'Server Not Found', 
        message: `MCP server with id '${serverId}' not found` 
      });
    }
    
    // Get the server endpoint
    const endpoint = server.endpoints[0];
    if (!endpoint || !endpoint.url) {
      return res.status(500).json({ 
        error: 'Invalid Configuration', 
        message: `No endpoint URL configured for server '${serverId}'` 
      });
    }
    
    // Forward the request to the MCP server
    const response = await axios.get(
      `${endpoint.url}/${resourceName}`,
      {
        params: query,
        timeout: 30000
      }
    );
    
    res.json(response.data);
  } catch (error) {
    console.error('MCP Gateway Error:', error.message);
    if (error.response) {
      res.status(error.response.status).json({ 
        error: 'MCP Server Error', 
        message: error.response.data || error.message 
      });
    } else {
      res.status(500).json({ 
        error: 'Internal Server Error', 
        message: error.message 
      });
    }
  }
});

// Start server
const PORT = config.api.port || 8081;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`MCP Gateway listening on port ${PORT}`);
  console.log(`Configuration loaded for ${config.servers ? config.servers.length : 0} MCP servers`);
  
  // Log server details
  config.servers.forEach(server => {
    console.log(`- ${server.name} (${server.id}): ${server.endpoints[0].url}`);
  });
});

module.exports = app;
