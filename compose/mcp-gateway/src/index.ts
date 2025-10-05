import express, { Request, Response } from "express";
import * as fs from "fs";
import * as yaml from "yaml";
import axios from "axios";

const app = express();
app.use(express.json());

// Read configuration file
const configPath = process.env.CONFIG_PATH || "./config.yaml";
const configContent = fs.readFileSync(configPath, "utf8");
const config = yaml.parse(configContent);

const PORT = config.api?.port || process.env.PORT || 3000;

// Health check endpoint
app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "mcp-gateway" });
});

// Forward tool requests to MCP servers
app.post("/tools/:serverId/:toolName", async (req: Request, res: Response) => {
  try {
    const { serverId, toolName } = req.params;
    
    // Find the server configuration
    const server = config.servers.find((s: any) => s.id === serverId);
    if (!server) {
      return res.status(404).json({ error: `Server ${serverId} not found` });
    }
    
    // Find the server endpoint
    const endpoint = server.endpoints.find((e: any) => e.protocol === "mcp");
    if (!endpoint) {
      return res.status(500).json({ error: `No MCP endpoint found for server ${serverId}` });
    }
    
    // Forward the tool request to the MCP server
    const response = await axios.post(
      `${endpoint.url}/tools/${toolName}`,
      req.body,
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 30000,
      }
    );
    
    // Return the response from the MCP server
    res.json(response.data);
  } catch (error: any) {
    console.error("Error forwarding tool request:", error);
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else if (error.request) {
      res.status(500).json({ error: "No response from MCP server" });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

// Forward resource requests to MCP servers
app.post("/resources/:serverId/:resourceName", async (req: Request, res: Response) => {
  try {
    const { serverId, resourceName } = req.params;
    
    // Find the server configuration
    const server = config.servers.find((s: any) => s.id === serverId);
    if (!server) {
      return res.status(404).json({ error: `Server ${serverId} not found` });
    }
    
    // Find the server endpoint
    const endpoint = server.endpoints.find((e: any) => e.protocol === "mcp");
    if (!endpoint) {
      return res.status(500).json({ error: `No MCP endpoint found for server ${serverId}` });
    }
    
    // Forward the resource request to the MCP server
    const response = await axios.post(
      `${endpoint.url}/resources/${resourceName}`,
      req.body,
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 30000,
      }
    );
    
    // Return the response from the MCP server
    res.json(response.data);
  } catch (error: any) {
    console.error("Error forwarding resource request:", error);
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else if (error.request) {
      res.status(500).json({ error: "No response from MCP server" });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

app.get("/", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "mcp-gateway" });
});

// Export app for testing
export default app;

app.listen(PORT, () => {
  console.log(`MCP Gateway running on port ${PORT}`);
});
