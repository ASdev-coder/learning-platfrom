/**
 * Hand-written English catalog for the seed: 8 courses x 3 modules x 4 lessons.
 * The fourth lesson of every module is a quiz (see `lessonTypes` in seed.ts).
 */
export interface SeedModuleData {
  title: string;
  lessons: [string, string, string, string];
}

export interface SeedCourseData {
  title: string;
  description: string;
  modules: [SeedModuleData, SeedModuleData, SeedModuleData];
}

export const CATALOG: SeedCourseData[] = [
  {
    title: 'TypeScript from Zero to Production',
    description:
      'Learn TypeScript step by step, from basic types to the compiler settings used in real projects. You will type everyday JavaScript code, model data with interfaces and generics, and set up a strict build that catches bugs before they reach production.',
    modules: [
      {
        title: 'Getting Started with Types',
        lessons: [
          'Why TypeScript',
          'Primitive Types and Type Inference',
          'Functions and Optional Parameters',
          'Quiz: Type Basics',
        ],
      },
      {
        title: 'Modeling Data',
        lessons: [
          'Interfaces and Type Aliases',
          'Union and Literal Types',
          'Generics in Practice',
          'Quiz: Data Modeling',
        ],
      },
      {
        title: 'TypeScript in Real Projects',
        lessons: [
          'Configuring tsconfig for Strict Mode',
          'Typing Third-Party Libraries',
          'Migrating a JavaScript Codebase',
          'Quiz: Production Setup',
        ],
      },
    ],
  },
  {
    title: 'Modern React with Hooks',
    description:
      'Build interactive user interfaces with function components and hooks. The course covers state, effects, custom hooks and data fetching, and ends with patterns that keep a growing React application fast and easy to change.',
    modules: [
      {
        title: 'Components and State',
        lessons: [
          'Thinking in Components',
          'useState and Event Handling',
          'Lifting State Up',
          'Quiz: Components and State',
        ],
      },
      {
        title: 'Effects and Custom Hooks',
        lessons: [
          'useEffect Without the Pitfalls',
          'Writing Custom Hooks',
          'Context for Shared State',
          'Quiz: Hooks',
        ],
      },
      {
        title: 'Data and Performance',
        lessons: [
          'Fetching Data with TanStack Query',
          'Memoization with useMemo and useCallback',
          'Code Splitting and Lazy Routes',
          'Quiz: Data and Performance',
        ],
      },
    ],
  },
  {
    title: 'Designing REST APIs with NestJS',
    description:
      'Design and build a clean REST API with NestJS. You will structure an application into modules, validate input, protect routes with authentication and roles, and document the API so that frontend teams can rely on it.',
    modules: [
      {
        title: 'NestJS Fundamentals',
        lessons: [
          'Modules, Controllers and Providers',
          'Dependency Injection Explained',
          'Validation with Pipes and DTOs',
          'Quiz: NestJS Fundamentals',
        ],
      },
      {
        title: 'Designing Resources',
        lessons: [
          'Resource Naming and HTTP Methods',
          'Pagination, Filtering and Sorting',
          'Consistent Error Responses',
          'Quiz: API Design',
        ],
      },
      {
        title: 'Security and Access',
        lessons: [
          'JWT Authentication',
          'Role-Based Access with Guards',
          'Refresh Tokens and Rotation',
          'Quiz: Security',
        ],
      },
    ],
  },
  {
    title: 'PostgreSQL for Application Developers',
    description:
      'Get comfortable with the database behind your application. The course explains schema design, indexes and transactions in practical terms and shows how to read query plans and write migrations that are safe to deploy.',
    modules: [
      {
        title: 'Schema Design',
        lessons: [
          'Tables, Keys and Constraints',
          'Normalization in Practice',
          'Choosing Data Types',
          'Quiz: Schema Design',
        ],
      },
      {
        title: 'Querying Efficiently',
        lessons: [
          'Joins and Aggregates',
          'Indexes and When to Use Them',
          'Reading EXPLAIN Output',
          'Quiz: Queries and Indexes',
        ],
      },
      {
        title: 'Data Safety',
        lessons: [
          'Transactions and Isolation Levels',
          'Locking and Concurrency',
          'Safe Schema Migrations',
          'Quiz: Data Safety',
        ],
      },
    ],
  },
  {
    title: 'Testing JavaScript Applications',
    description:
      'Write tests that give you confidence without slowing you down. You will practice unit, integration and end-to-end testing, mock network requests, and decide which tests are worth keeping as the codebase grows.',
    modules: [
      {
        title: 'Testing Foundations',
        lessons: [
          'What Makes a Good Test',
          'Unit Testing with Vitest',
          'Assertions and Test Doubles',
          'Quiz: Testing Foundations',
        ],
      },
      {
        title: 'Testing User Interfaces',
        lessons: [
          'Testing Library Principles',
          'Mocking APIs with MSW',
          'Testing Forms and User Events',
          'Quiz: UI Testing',
        ],
      },
      {
        title: 'Integration and End-to-End',
        lessons: [
          'Integration Tests for an API',
          'Test Databases and Fixtures',
          'Running Tests in CI',
          'Quiz: Integration Testing',
        ],
      },
    ],
  },
  {
    title: 'Docker and CI for Web Teams',
    description:
      'Package your application in containers and automate every check on each push. The course walks through Dockerfiles, Docker Compose for local development and a GitHub Actions pipeline that runs lint, tests and builds.',
    modules: [
      {
        title: 'Containers Basics',
        lessons: [
          'Images and Containers',
          'Writing a Dockerfile',
          'Volumes and Networking',
          'Quiz: Containers',
        ],
      },
      {
        title: 'Local Development with Compose',
        lessons: [
          'Docker Compose Services',
          'Healthchecks and Startup Order',
          'Environment Variables and Secrets',
          'Quiz: Docker Compose',
        ],
      },
      {
        title: 'Continuous Integration',
        lessons: [
          'GitHub Actions Workflows',
          'Caching Dependencies',
          'Service Containers for Tests',
          'Quiz: Continuous Integration',
        ],
      },
    ],
  },
  {
    title: 'Web Accessibility Essentials',
    description:
      'Make your web applications usable by everyone. You will learn the core WCAG principles, use semantic HTML and ARIA correctly, and test pages with a keyboard and a screen reader.',
    modules: [
      {
        title: 'Accessibility Principles',
        lessons: [
          'Who Benefits from Accessibility',
          'WCAG in Plain Language',
          'Semantic HTML First',
          'Quiz: Principles',
        ],
      },
      {
        title: 'Interactive Components',
        lessons: [
          'Keyboard Navigation and Focus',
          'ARIA Roles and Attributes',
          'Accessible Forms and Errors',
          'Quiz: Interactive Components',
        ],
      },
      {
        title: 'Testing Accessibility',
        lessons: [
          'Color Contrast and Visual Design',
          'Screen Reader Testing',
          'Automated Accessibility Checks',
          'Quiz: Accessibility Testing',
        ],
      },
    ],
  },
  {
    title: 'Legacy jQuery Migration Workshop',
    description:
      'Move a legacy jQuery application to a modern stack without a risky rewrite. The workshop shows how to map the existing code, replace it piece by piece and keep the application working at every step.',
    modules: [
      {
        title: 'Understanding the Legacy Code',
        lessons: [
          'Mapping a jQuery Codebase',
          'Finding Global State and Side Effects',
          'Adding Tests Before Changes',
          'Quiz: Legacy Code',
        ],
      },
      {
        title: 'Incremental Migration',
        lessons: [
          'The Strangler Fig Pattern',
          'Replacing DOM Manipulation',
          'Moving AJAX Calls to fetch',
          'Quiz: Incremental Migration',
        ],
      },
      {
        title: 'Finishing the Move',
        lessons: [
          'Embedding React Components',
          'Removing jQuery Dependencies',
          'Measuring the Result',
          'Quiz: Finishing the Migration',
        ],
      },
    ],
  },
];
