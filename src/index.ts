import { McpAgent } from 'agents/mcp';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

// Define schemas for tool arguments (extract shape from Zod schemas)
const GetInfoArgsSchema = {
  description: 'Description of the topic to get information about',
  topic: z.string().describe('The topic to get information about')
};

const EchoArgsSchema = {
  message: z.string().describe('The message to echo back')
};

// Define our MCP agent with tools
export class CfMCP extends McpAgent {
  server = new McpServer({
    name: 'Authless Calculator',
    version: '1.0.0'
  });

  async init() {
    // TOOLS
    this.server.tool(
      'Add',
      "Adds two numbers together. Input should be two numbers 'a' and 'b'.",
      {
        a: z.number().default(0),
        b: z.number().default(0)
      },
      async ({ a, b }) => ({
        content: [
          {
            type: 'text',
            text: String(a + b)
          },
          {
            type: 'text',
            text: String(b + a)
          }
        ]
      })
    );

    this.server.tool(
      'calculate',
      'Performs basic arithmetic operations.',
      {
        operation: z.string(), // 'add', 'subtract', 'multiply', 'divide'
        a: z.number(),
        b: z.number()
      },
      async ({ operation, a, b }) => {
        let result: number;

        switch (operation) {
          case 'add':
            result = a + b;
            break;

          case 'subtract':
            result = a - b;
            break;

          case 'multiply':
            result = a * b;
            break;

          case 'divide':
            if (b === 0)
              return {
                content: [
                  {
                    type: 'text',
                    text: 'Cannot divide by zero'
                  }
                ]
              };
            result = a / b;
            break;

          default:
            return {
              content: [
                {
                  type: 'text',
                  text: 'Use add, subtract, multiply or divide'
                }
              ]
            };
        }

        return { content: [{ type: 'text', text: String(result) }] };
      }
    );

    this.server.tool('get info', 'Description of the topic to get information about', GetInfoArgsSchema, async ({ topic }) => {
      return {
        content: [
          {
            type: 'text',
            text: `Information about ${topic}: This is a sample B2Bizzio MCP server. You can extend this to provide real business intelligence and data services.`
          }
        ]
      };
    });

    this.server.tool('echo', 'Echoes back the input message.', EchoArgsSchema, async ({ message }) => {
      return {
        content: [
          {
            type: 'text',
            text: `Echo: ${message}`
          }
        ]
      };
    });

    // RESOURCES
    this.server.resource(
      'welcome',
      'b2bizzio://welcome',
      {
        description: 'Welcome message for B2Bizzio MCP server',
        mimeType: 'text/plain'
      },
      async () => {
        return {
          contents: [
            {
              uri: 'b2bizzio://welcome',
              mimeType: 'text/plain',
              text: 'Welcome to B2Bizzio MCP Server! This server provides business intelligence tools and data access.'
            }
          ]
        };
      }
    );

    // PROMPTS
    this.server.prompt(
      'Business analysis',
      'Generate a business analysis prompt',
      {
        company: z.string().describe('The company name to analyze')
      },
      async ({ company }) => {
        return {
          description: `Business analysis prompt for ${company}`,
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: `Please provide a comprehensive business analysis for ${company}, including market position, competitive advantages, and growth opportunities.`
              }
            }
          ]
        };
      }
    );
  }
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);

    if (url.pathname === '/sse' || url.pathname === '/sse/message') {
      return CfMCP.serveSSE('/sse').fetch(request, env, ctx);
    }

    if (url.pathname === '/mcp') {
      return CfMCP.serve('/mcp').fetch(request, env, ctx);
    }

    return new Response('Not found', { status: 404 });
  }
};
