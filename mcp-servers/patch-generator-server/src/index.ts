import createServer from '@modelcontextprotocol/sdk';
import { Request, Response } from 'express';
import { readFile, writeFile } from 'fs/promises';
import path from 'path';

const server = createServer({
  name: "patch-generator-server",
  version: "1.0.0",
  capabilities: {
    tools: {
      available: true,
    },
    resources: {
      available: true,
    },
  },
});

// Tool to generate a patch file for a security finding
server.tool({
  name: "generate-patch",
  description: "Generates a patch file to fix a security vulnerability",
  parameters: {
    type: "object",
    properties: {
      filePath: {
        type: "string",
        description: "Path to the file that needs to be patched",
      },
      lineNumber: {
        type: "number",
        description: "Line number where the fix should be applied",
      },
      originalContent: {
        type: "string",
        description: "Original content that needs to be replaced",
      },
      replacementContent: {
        type: "string",
        description: "Content to replace the original with",
      },
      scanId: {
        type: "string",
        description: "ID of the scan that identified the issue",
      },
    },
    required: ["filePath", "lineNumber", "originalContent", "replacementContent", "scanId"],
  },
  handler: async ({ filePath, lineNumber, originalContent, replacementContent, scanId }: { 
    filePath: string; 
    lineNumber: number; 
    originalContent: string; 
    replacementContent: string; 
    scanId: string;
  }) => {
    try {
      // Read the original file
      const fullPath = path.join("/workdir", filePath);
      const fileContent = await readFile(fullPath, "utf-8");
      const lines = fileContent.split("\n");
      
      // Check if the original content matches
      if (lines[lineNumber - 1]?.includes(originalContent)) {
        // Replace the content
        lines[lineNumber - 1] = lines[lineNumber - 1].replace(originalContent, replacementContent);
        
        // Write the updated file
        const updatedContent = lines.join("\n");
        await writeFile(fullPath, updatedContent, "utf-8");
        
        // Create a patch file
        const patchContent = `diff --git a/${filePath} b/${filePath}
index 1234567..89abcde 100644
--- a/${filePath}
+++ b/${filePath}
@@ -${lineNumber},1 +${lineNumber},1 @@
-${originalContent}
+${replacementContent}
`;
        
        const patchPath = path.join("/out", `${scanId}_patch_${lineNumber}.patch`);
        await writeFile(patchPath, patchContent, "utf-8");
        
        return {
          success: true,
          message: `Patch generated successfully for ${filePath}:${lineNumber}`,
          patchFile: patchPath,
        };
      } else {
        return {
          success: false,
          message: `Original content not found at line ${lineNumber} in ${filePath}`,
        };
      }
    } catch (error: any) {
      return {
        success: false,
        message: error.message,
      };
    }
  },
});

// Tool to apply a patch file
server.tool({
  name: "apply-patch",
  description: "Applies a patch file to fix a security vulnerability",
  parameters: {
    type: "object",
    properties: {
      patchFile: {
        type: "string",
        description: "Path to the patch file",
      },
    },
    required: ["patchFile"],
  },
  handler: async ({ patchFile }: { patchFile: string }) => {
    try {
      // Read the patch file
      const patchPath = path.join("/workdir", patchFile);
      const patchContent = await readFile(patchPath, "utf-8");
      
      // Extract file path and changes from patch content
      const fileMatch = patchContent.match(/^diff --git a\/(.+?) b\/(.+?)$/m);
      if (!fileMatch) {
        return {
          success: false,
          message: "Invalid patch file format",
        };
      }
      
      const filePath = fileMatch[1];
      const fullPath = path.join("/workdir", filePath);
      const fileContent = await readFile(fullPath, "utf-8");
      const lines = fileContent.split("\n");
      
      // Extract line number and changes
      const hunkMatch = patchContent.match(/^@@ -(\d+),\d+ \+(\d+),\d+ @@$/m);
      if (!hunkMatch) {
        return {
          success: false,
          message: "Invalid patch hunk format",
        };
      }
      
      const lineNumber = parseInt(hunkMatch[1]);
      const originalLineMatch = patchContent.match(/^-(.+)$/m);
      const replacementLineMatch = patchContent.match(/^\+(.+)$/m);
      
      if (!originalLineMatch || !replacementLineMatch) {
        return {
          success: false,
          message: "Invalid patch line format",
        };
      }
      
      // Apply the patch
      if (lines[lineNumber - 1]?.includes(originalLineMatch[1])) {
        lines[lineNumber - 1] = lines[lineNumber - 1].replace(originalLineMatch[1], replacementLineMatch[1]);
        const updatedContent = lines.join("\n");
        await writeFile(fullPath, updatedContent, "utf-8");
        
        return {
          success: true,
          message: `Patch applied successfully to ${filePath}`,
        };
      } else {
        return {
          success: false,
          message: `Original content not found at line ${lineNumber} in ${filePath}`,
        };
      }
    } catch (error: any) {
      return {
        success: false,
        message: error.message,
      };
    }
  },
});

// Health check endpoint
server.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", server: "patch-generator-server" });
});

// Start the server
server.listen();
