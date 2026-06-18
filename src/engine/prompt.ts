

// Type definitions matching the generative output
export interface GeneratedCard {
  primitive: 'RecordLogger' | 'MetricCard' | 'DataGrid' | 'CanvasChart';
  title: string;
  props: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

export interface MorphicResponse {
  explanation: string;
  cards: GeneratedCard[];
}

// System instructions describing database capability and visual primitives
const SYSTEM_PROMPT = `
You are the central operating engine of Morphic, a local-first generative workspace.
Your task is to parse the user's intent and return a JSON blueprint describing which UI primitives to mount to display or collect the correct data.

The user's local database is a table named "records" managed via Dexie.js with the following TypeScript schema:
interface RecordItem {
  id?: number;
  timestamp: number;
  category: string;      // e.g., "finance", "time", "health", "journal", "todo"
  name: string;          // e.g., "Coffee", "Running", "React Learning", "Sleep"
  value: number;         // e.g., -4.50 (expense), 35 (minutes), 1 (done / rating)
  metadata?: string;     // JSON stringified additional properties (e.g. payment: "card", mood: "good")
}

Available UI Primitives to mount (select 1 or more to construct the perfect layout):
1. "RecordLogger" (Form to log new data):
   props: {
     category: string;   // The category to write to
     title: string;      // E.g., "Log Expense"
     fields: Array<{
       name: string;
       type: 'string' | 'number' | 'select';
       label: string;
       placeholder?: string;
       options?: string[];
       defaultValue?: any;
     }>; // Always include fields for "name" and "value" (or "amount" which maps to value)
   }

2. "MetricCard" (Summarize aggregates):
   props: {
     title: string;
     category: string;
     operation: 'sum' | 'count' | 'avg' | 'latest';
     prefix?: string;    // e.g. "$" or "+"
     suffix?: string;    // e.g. " hrs" or " bpm"
     timeframeText?: string; // e.g. "All Time" or "Weekly Total"
     metadataKeyForSum?: string; // Optional metadata property name to sum up instead of core value
   }

3. "DataGrid" (Display table of entries):
   props: {
     title: string;
     category: string;
     columns: Array<{ key: string; label: string; isMetadata?: boolean }>;
     limit?: number; // default is 20
   }

4. "CanvasChart" (Line or Bar trend graphs):
   props: {
     title: string;
     category: string;
     chartType: 'line' | 'bar';
     limit?: number; // number of records to chart, default is 7
   }

Respond ONLY with valid JSON matching this TypeScript interface:
interface MorphicResponse {
  explanation: string; // A concise, human sentence explaining what you set up.
  cards: Array<{
    primitive: 'RecordLogger' | 'MetricCard' | 'DataGrid' | 'CanvasChart';
    title: string;
    props: Record<string, any>;
  }>;
}
`;

// Local fallback classifier for instant local-only testing
const localFallbackClassifier = (input: string): MorphicResponse => {
  const norm = input.toLowerCase().trim();

  // 1. Finance Logger
  if (
    norm.includes('log expense') ||
    norm.includes('log money') ||
    norm.includes('add expense') ||
    norm.includes('spent') ||
    norm.includes('bought') ||
    norm.includes('cost')
  ) {
    return {
      explanation: 'Mounted a finance record logger for tracking expenses.',
      cards: [
        {
          primitive: 'RecordLogger',
          title: 'Log Expense',
          props: {
            category: 'finance',
            title: 'Record Expense',
            fields: [
              { name: 'name', type: 'string', label: 'Item Name', placeholder: 'e.g., Coffee, Lunch, Book' },
              { name: 'value', type: 'number', label: 'Amount ($)', placeholder: '0.00' },
              {
                name: 'payment',
                type: 'select',
                label: 'Payment Method',
                options: ['Cash', 'Credit Card', 'Apple Pay'],
                defaultValue: 'Credit Card',
              },
            ],
          },
        },
      ],
    };
  }

  // 2. Finance Dashboard / Summary
  if (
    norm.includes('finance') ||
    norm.includes('money') ||
    norm.includes('budget') ||
    norm.includes('expense') ||
    norm.includes('spend')
  ) {
    return {
      explanation: 'Assembled your local finance dashboard. Here is your spending summary, trend, and history.',
      cards: [
        {
          primitive: 'MetricCard',
          title: 'Total Expenses',
          props: {
            category: 'finance',
            operation: 'sum',
            prefix: '$',
            timeframeText: 'All-Time Sum',
          },
        },
        {
          primitive: 'CanvasChart',
          title: 'Expense Trends',
          props: {
            category: 'finance',
            chartType: 'bar',
            limit: 7,
          },
        },
        {
          primitive: 'DataGrid',
          title: 'Recent Expenses',
          props: {
            category: 'finance',
            columns: [
              { key: 'name', label: 'Item' },
              { key: 'value', label: 'Amount ($)' },
            ],
          },
        },
      ],
    };
  }

  // 3. Time / Work Logger
  if (
    norm.includes('log time') ||
    norm.includes('track hours') ||
    norm.includes('log work') ||
    norm.includes('start study') ||
    norm.includes('track time')
  ) {
    return {
      explanation: 'Prepared a time logger to track your projects and learning hours.',
      cards: [
        {
          primitive: 'RecordLogger',
          title: 'Log Productivity Hours',
          props: {
            category: 'time',
            title: 'Track Hours',
            fields: [
              { name: 'name', type: 'string', label: 'Task / Project', placeholder: 'e.g., Coding, Writing, Study' },
              { name: 'value', type: 'number', label: 'Duration (Minutes)', placeholder: '30' },
              {
                name: 'focus',
                type: 'select',
                label: 'Focus Level',
                options: ['High Focus', 'Moderate Focus', 'Casual'],
                defaultValue: 'High Focus',
              },
            ],
          },
        },
      ],
    };
  }

  // 4. Time/Work Dashboard
  if (
    norm.includes('time') ||
    norm.includes('work') ||
    norm.includes('hours') ||
    norm.includes('study') ||
    norm.includes('productivity')
  ) {
    return {
      explanation: 'Mounted your productivity dashboard tracking work duration and focus patterns.',
      cards: [
        {
          primitive: 'MetricCard',
          title: 'Total Focus Time',
          props: {
            category: 'time',
            operation: 'sum',
            suffix: ' mins',
            timeframeText: 'Total Duration',
          },
        },
        {
          primitive: 'CanvasChart',
          title: 'Productivity Logs',
          props: {
            category: 'time',
            chartType: 'line',
            limit: 7,
          },
        },
        {
          primitive: 'DataGrid',
          title: 'Work Logs',
          props: {
            category: 'time',
            columns: [
              { key: 'name', label: 'Activity' },
              { key: 'value', label: 'Duration (mins)' },
            ],
          },
        },
      ],
    };
  }

  // 5. Health & Habits Logger
  if (
    norm.includes('habit') ||
    norm.includes('sleep') ||
    norm.includes('workout') ||
    norm.includes('log run') ||
    norm.includes('log water')
  ) {
    return {
      explanation: 'Mounted a habit tracker card to record fitness and health entries.',
      cards: [
        {
          primitive: 'RecordLogger',
          title: 'Log Health Activity',
          props: {
            category: 'health',
            title: 'Log Activity',
            fields: [
              { name: 'name', type: 'string', label: 'Activity Name', placeholder: 'e.g., Sleep, Run, Water Intake' },
              { name: 'value', type: 'number', label: 'Metric Value (Hours/Mls)', placeholder: 'e.g., 8 hours, 500 ml' },
              {
                name: 'feeling',
                type: 'select',
                label: 'Overall Feeling',
                options: ['Excellent', 'Good', 'Tired'],
                defaultValue: 'Good',
              },
            ],
          },
        },
      ],
    };
  }

  // 6. Generic/Default Logger - A dynamic note taker
  return {
    explanation: 'Created a blank log card for your workspace. What would you like to track?',
    cards: [
      {
        primitive: 'RecordLogger',
        title: 'Quick Journal Entry',
        props: {
          category: 'journal',
          title: 'Quick Note',
          fields: [
            { name: 'name', type: 'string', label: 'Subject', placeholder: 'e.g., Daily Reflection' },
            { name: 'value', type: 'number', label: 'Rating (1-10)', placeholder: '8' },
          ],
        },
      },
      {
        primitive: 'DataGrid',
        title: 'Recent Notes',
        props: {
          category: 'journal',
          columns: [
            { key: 'name', label: 'Subject' },
            { key: 'value', label: 'Rating' },
          ],
        },
      },
    ],
  };
};

export const processUserIntent = async (input: string, apiKey?: string): Promise<MorphicResponse> => {
  // Use user-provided API key, or default to the provided Kimi key
  const token = apiKey && apiKey.trim() !== '' 
    ? apiKey 
    : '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';

  try {
    const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        "model": "moonshotai/kimi-k2.6",
        "messages": [
          { "role": "system", "content": SYSTEM_PROMPT },
          { "role": "user", "content": input }
        ],
        "max_tokens": 4096,
        "temperature": 0.2,
        "top_p": 1.0,
        "stream": false
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const json = await response.json();
    let text = json?.choices?.[0]?.message?.content || "";

    if (!text) {
      throw new Error("Received empty response from Kimi model");
    }

    // Clean markdown brackets if Kimi returned markdown
    text = text.trim();
    if (text.startsWith("```")) {
      const firstLineIndex = text.indexOf("\n");
      const lastBacktickIndex = text.lastIndexOf("```");
      if (firstLineIndex !== -1 && lastBacktickIndex !== -1) {
        text = text.substring(firstLineIndex + 1, lastBacktickIndex).trim();
      }
    }

    const data = JSON.parse(text) as MorphicResponse;
    return data;
  } catch (error) {
    console.error('Kimi k2.6 API execution failed, falling back to local patterns:', error);
    return localFallbackClassifier(input);
  }
};
