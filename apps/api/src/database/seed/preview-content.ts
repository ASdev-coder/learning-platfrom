/**
 * Lesson texts for `pnpm seed:preview`: Markdown with headings, lists, quotes and code blocks,
 * assembled from the fragments below. Callers pass a seeded faker, so the output is deterministic.
 */
import { type Faker } from '@faker-js/faker';

export interface PreviewModuleSeed {
  title: string;
  /** Short noun phrase used inside sentences, e.g. "request validation". */
  subject: string;
  lessons: string[];
}

export const PREVIEW_MODULES: PreviewModuleSeed[] = [
  {
    title: 'Project setup',
    subject: 'the project skeleton',
    lessons: [
      'Choosing a runtime and a framework',
      'Workspace layout',
      'Strict TypeScript settings',
      'Linting and formatting',
      'Environment configuration',
      'Logging from day one',
      'Local database in Docker',
      'Quiz: Project setup',
    ],
  },
  {
    title: 'HTTP fundamentals',
    subject: 'HTTP semantics',
    lessons: [
      'Resources and URLs',
      'Methods and idempotency',
      'Status codes that mean something',
      'Headers you should know',
      'Content negotiation',
      'Error bodies',
      'CORS without guesswork',
      'Quiz: HTTP fundamentals',
    ],
  },
  {
    title: 'Routing and validation',
    subject: 'request validation',
    lessons: [
      'Controllers and routes',
      'Path and query parameters',
      'Validating request bodies',
      'Transforming input',
      'Shared contracts between api and web',
      'Versioning an API',
      'Documenting endpoints',
      'Quiz: Routing and validation',
    ],
  },
  {
    title: 'Working with PostgreSQL',
    subject: 'the database layer',
    lessons: [
      'Modelling tables',
      'Migrations',
      'Queries with an ORM',
      'Raw SQL when it is clearer',
      'Transactions',
      'Constraints as documentation',
      'Seeding test data',
      'Quiz: Working with PostgreSQL',
    ],
  },
  {
    title: 'Authentication',
    subject: 'authentication',
    lessons: [
      'Passwords and hashing',
      'Access tokens',
      'Refresh token rotation',
      'Guards and decorators',
      'Logging out everywhere',
      'Rate limiting sign-in',
      'Testing authenticated routes',
      'Quiz: Authentication',
    ],
  },
  {
    title: 'Authorization',
    subject: 'authorization rules',
    lessons: [
      'Roles and permissions',
      'Ownership checks',
      '403 or 404',
      'Policies in one place',
      'Admin tools',
      'Auditing changes',
      'Testing access rules',
      'Quiz: Authorization',
    ],
  },
  {
    title: 'Pagination and search',
    subject: 'list endpoints',
    lessons: [
      'Offset pagination',
      'Cursor pagination',
      'Stable sorting',
      'Filtering',
      'Full-text search',
      'Counting rows',
      'Designing list responses',
      'Quiz: Pagination and search',
    ],
  },
  {
    title: 'Testing',
    subject: 'automated tests',
    lessons: [
      'Unit tests for services',
      'Mocking the database or not',
      'End-to-end tests over HTTP',
      'Fixtures that stay readable',
      'Testing time and dates',
      'Contract tests for the web',
      'Running tests in CI',
      'Quiz: Testing',
    ],
  },
  {
    title: 'Background work',
    subject: 'background jobs',
    lessons: [
      'When a request should not wait',
      'Job queues',
      'Retries and backoff',
      'Idempotent handlers',
      'Scheduled tasks',
      'Sending email',
      'Observing jobs',
      'Quiz: Background work',
    ],
  },
  {
    title: 'Shipping to production',
    subject: 'deployment',
    lessons: [
      'Building a container image',
      'Configuration per environment',
      'Health checks',
      'Zero-downtime migrations',
      'Metrics and tracing',
      'Incident checklists',
      'Keeping dependencies fresh',
      'Quiz: Shipping to production',
    ],
  },
];

const OPENERS = [
  'In this lesson we look at {lesson} and where it fits into {subject}.',
  '{lesson} is one of those topics that looks small until a production incident proves otherwise.',
  'This lesson covers {lesson}: what problem it solves, the trade-offs, and a version you can copy into your own service.',
  'Most teams meet {lesson} in their first month of building an API, usually by getting it slightly wrong.',
  'We continue with {subject} and focus on {lesson}.',
];

const MIDDLES = [
  'We start from a plain example, then add the cases that real users trigger: empty input, concurrent requests and partial failures.',
  'You will see the code we use in the course project and the reasons behind each decision, so you can adapt it instead of copying it.',
  'The goal is not to memorise an API but to understand which guarantees you get and which ones you have to build yourself.',
  'Along the way we point out the mistakes that reviewers see most often and how to spot them before they reach production.',
];

const CLOSERS = [
  'By the end you should be able to explain the approach to a teammate in two minutes.',
  'Keep the course repository open; every snippet below runs as is.',
  'Expect about {minutes} minutes of reading and the same again for the exercise.',
  'There is a short checklist at the end to review your own code against.',
];

const SECTION_TITLES = [
  'The problem',
  'A first version',
  'What can go wrong',
  'Edge cases',
  'A better version',
  'How it looks in the course project',
  'Testing it',
  'Performance notes',
  'Security notes',
  'Common mistakes',
  'Trade-offs',
  'In production',
];

const PARAGRAPHS = [
  'A good rule of thumb for {subject} is to make the common path boring. If a new teammate can read the handler from top to bottom and predict every response, you are in good shape. Clever shortcuts tend to move complexity into places nobody looks at until something breaks.',
  'Start by writing down the inputs and outputs. For {lesson} that means listing what the client sends, what the server stores and what the client gets back, including the failure cases. The list is usually shorter than expected, and it becomes the outline of your tests.',
  'It is tempting to handle every case inside the controller. Resist it: the controller should translate HTTP into a call to a service and back. Business rules live in the service, queries live in a repository, and each layer can be tested on its own.',
  'Errors deserve the same design effort as successful responses. Pick one error body shape for the whole API, return the same status code for the same situation everywhere, and never leak internal details such as stack traces or SQL in the message.',
  'Think about what happens when two requests arrive at the same time. Many bugs in {subject} are invisible in manual testing because a human clicks one button at a time, while real clients retry, double-submit and run in parallel.',
  'Names matter more than they seem. A function called `findActive` that also returns archived rows will cost someone an afternoon. When behaviour changes, rename the function rather than adding a comment that explains the surprise.',
  'Measure before you optimise. Most endpoints spend their time waiting on the network or the database, and the fix is usually a better query or fewer round trips rather than faster JavaScript.',
  'Configuration should fail fast. Validate environment variables when the process starts and refuse to boot with a missing secret. A crash at startup is much cheaper than a half-working service that fails on the first real request.',
  'Keep the contract between the api and the web in one place. Shared types do not replace validation on the server, but they make the compiler point at every caller when a field is renamed.',
  'Log what you would need during an incident: a request id, the user id, the route and the outcome. Avoid logging full request bodies, because sooner or later one of them contains a password or a token.',
  'Defaults are decisions. A page size of 20, a timeout of 5 seconds or a retry count of 3 should be written down as named constants with a short reason, so the next person can change them with confidence.',
  'When you are unsure between two designs, choose the one that is easier to delete. Small modules with clear boundaries can be replaced; tangled helpers that everything imports tend to stay forever.',
  'Write the test that would have caught the last bug you fixed. Over time this builds a suite that reflects how the system actually fails rather than how we imagine it fails.',
  'Do not trust the client for anything that matters. The web app may hide a button, but the api must still check the role, the ownership and the state of the resource on every request.',
  'Prefer explicit transactions for operations that touch more than one table. Without them, a failure halfway through leaves data that no code path expects, and those rows are hard to find later.',
  'Document the reason, not the mechanics. The code already says what it does; a one-line note on why a limit exists or why an order matters saves the next reader from reverse engineering it.',
  'Use the database for what it is good at. Uniqueness, foreign keys and check constraints are enforced for every writer, including scripts and migrations that bypass your service code.',
  'Treat time carefully. Store timestamps in UTC, convert to the user time zone only for display, and inject a clock into code that depends on "now" so tests can control it.',
];

const BULLETS = [
  'Validate input at the edge and fail with a clear 400.',
  'Return the same error shape from every endpoint.',
  'Keep handlers thin; move rules into services.',
  'Make retries safe by designing idempotent operations.',
  'Add an index only after reading the query plan.',
  'Prefer one query with a join over a query per row.',
  'Hide resources that the user may not see with 404.',
  'Write the migration and its rollback together.',
  'Log a request id with every line.',
  'Pin dependency versions and update them on purpose.',
  'Use constants for limits and explain them once.',
  'Test the failure path, not only the happy path.',
  'Never put secrets into URLs or logs.',
  'Measure on realistic data before optimising.',
];

const TIPS = [
  '> **Tip.** If a test needs a long setup, the code under test probably does too much. Split it before adding more mocks.',
  '> **Note.** The examples use PostgreSQL 16, but nothing here depends on features newer than version 13.',
  '> **Warning.** Do not catch errors only to log and rethrow them. The global filter already logs, and duplicate logs hide the real cause.',
  '> **Tip.** Run the query with `EXPLAIN ANALYZE` on production-sized data before and after the change, and keep both plans in the pull request.',
  '> **Note.** The same rule applies to the web app: the server is the source of truth, the client only mirrors it.',
];

const SNIPPETS: { lang: string; code: string }[] = [
  {
    lang: 'ts',
    code: `@Controller('courses')
export class CoursesController {
  constructor(private readonly courses: CoursesService) {}

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<CourseDto> {
    const course = await this.courses.findVisible(id);
    if (!course) throw new NotFoundException('Course not found');
    return toCourseDto(course);
  }
}`,
  },
  {
    lang: 'ts',
    code: `export class CreateLessonDto {
  @IsString()
  @MaxLength(200)
  title!: string;

  @IsEnum(LessonType)
  type!: LessonType;

  @IsInt()
  @Min(1)
  @Max(600)
  durationMin!: number;
}`,
  },
  {
    lang: 'ts',
    code: `export async function withRetry<T>(
  task: () => Promise<T>,
  { attempts = 3, baseDelayMs = 200 } = {},
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      await sleep(baseDelayMs * 2 ** attempt);
    }
  }
  throw lastError;
}`,
  },
  {
    lang: 'ts',
    code: `const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  PORT: z.coerce.number().int().default(3000),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return envSchema.parse(source);
}`,
  },
  {
    lang: 'ts',
    code: `it('hides a draft course from students with 404', async () => {
  const token = await login(app, 'student@learn.test');
  await request(app.getHttpServer())
    .get(\`/courses/\${draft.id}\`)
    .set('Authorization', \`Bearer \${token}\`)
    .expect(404);
});`,
  },
  {
    lang: 'ts',
    code: `@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowed = this.reflector.get<Role[]>(ROLES_KEY, context.getHandler());
    if (!allowed) return true;
    const { user } = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    return user !== undefined && allowed.includes(user.role);
  }
}`,
  },
  {
    lang: 'ts',
    code: `export async function enroll(manager: EntityManager, userId: string, courseId: string) {
  return manager.transaction(async (tx) => {
    const course = await tx.findOneByOrFail(CourseEntity, { id: courseId });
    if (course.status !== CourseStatus.Published) throw new ConflictException();
    return tx.save(EnrollmentEntity, { userId, courseId, status: EnrollmentStatus.Active });
  });
}`,
  },
  {
    lang: 'ts',
    code: `interface Page<T> {
  items: T[];
  nextPage: string | null;
}

export function toPageToken(row: { position: number; id: string }): string {
  return Buffer.from(\`\${row.position}|\${row.id}\`).toString('base64url');
}`,
  },
  {
    lang: 'ts',
    code: `const hash = await bcrypt.hash(password, 12);
const user = await users.save({ email: email.toLowerCase(), passwordHash: hash });

const valid = await bcrypt.compare(candidate, user.passwordHash);
if (!valid) throw new UnauthorizedException('Invalid email or password');`,
  },
  {
    lang: 'ts',
    code: `export function useCourse(id: string) {
  return useQuery({
    queryKey: ['courses', 'detail', id],
    queryFn: ({ signal }) => api.get<CourseDto>(\`/courses/\${id}\`, { signal }),
    staleTime: 30_000,
  });
}`,
  },
  {
    lang: 'sql',
    code: `CREATE TABLE enrollments (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  course_id   uuid NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  status      enrollment_status NOT NULL DEFAULT 'active',
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_enrollments_user_course UNIQUE (user_id, course_id)
);`,
  },
  {
    lang: 'sql',
    code: `SELECT c.id, c.title, COUNT(e.id) AS enrolled
FROM courses c
LEFT JOIN enrollments e ON e.course_id = c.id AND e.status <> 'cancelled'
WHERE c.status = 'published'
GROUP BY c.id
ORDER BY enrolled DESC, c.id
LIMIT 20;`,
  },
  {
    lang: 'sql',
    code: `EXPLAIN (ANALYZE, BUFFERS)
SELECT *
FROM lessons l
JOIN modules m ON m.id = l.module_id
WHERE m.course_id = '8b0f0d4e-2f5c-4a8e-9b61-3c2f1f8a7d10'
ORDER BY m.position, l.position;`,
  },
  {
    lang: 'sql',
    code: `BEGIN;
UPDATE enrollments
SET status = 'completed', completed_at = now()
WHERE id = $1 AND status = 'active'
RETURNING id, status;
COMMIT;`,
  },
  {
    lang: 'sql',
    code: `CREATE INDEX CONCURRENTLY idx_enrollments_course_id
  ON enrollments (course_id)
  WHERE status <> 'cancelled';`,
  },
  {
    lang: 'bash',
    code: `docker compose up -d --wait postgres
pnpm migration:run
pnpm seed
pnpm dev`,
  },
  {
    lang: 'bash',
    code: `curl -s localhost:3000/auth/login \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"student@learn.test","password":"Password123!"}' | jq .accessToken`,
  },
  {
    lang: 'bash',
    code: `pnpm --filter @edtech/api test -- --watch
pnpm --filter @edtech/api test:e2e -- -t "enrollments"`,
  },
  {
    lang: 'bash',
    code: `docker build -t learn-api:$(git rev-parse --short HEAD) -f apps/api/Dockerfile .
docker run --rm -p 3000:3000 --env-file apps/api/.env learn-api:$(git rev-parse --short HEAD)`,
  },
  {
    lang: 'json',
    code: `{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "details": [{ "field": "durationMin", "message": "must not be greater than 600" }]
}`,
  },
  {
    lang: 'json',
    code: `{
  "items": [{ "id": "c1", "title": "Intro to SQL" }],
  "page": 1,
  "pageSize": 20,
  "total": 41,
  "totalPages": 3
}`,
  },
  {
    lang: 'json',
    code: `{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "module": "NodeNext",
    "target": "ES2023"
  }
}`,
  },
  {
    lang: 'yaml',
    code: `services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: learn
      POSTGRES_PASSWORD: learn
    ports:
      - '5433:5432'
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U learn']
      interval: 2s`,
  },
  {
    lang: 'yaml',
    code: `name: ci
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint && pnpm typecheck && pnpm test`,
  },
];

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? key);
}

function code({ lang, code: body }: { lang: string; code: string }): string {
  return `\`\`\`${lang}\n${body}\n\`\`\``;
}

/** Markdown of a regular lesson: an opening paragraph, then 7-9 sections with code. */
export function lessonContent(
  faker: Faker,
  module: PreviewModuleSeed,
  lesson: string,
  minutes: number,
): string {
  const values = { lesson: lesson.toLowerCase(), subject: module.subject, minutes: `${minutes}` };
  const opening = [
    faker.helpers.arrayElement(OPENERS),
    faker.helpers.arrayElement(MIDDLES),
    faker.helpers.arrayElement(CLOSERS),
  ]
    .map((sentence) => fill(sentence, values))
    .join(' ');
  // Sentence case for openers that start with the lesson name.
  const blocks = [opening.charAt(0).toUpperCase() + opening.slice(1)];

  const titles = faker.helpers.arrayElements(SECTION_TITLES, faker.number.int({ min: 7, max: 9 }));
  const snippets = faker.helpers.shuffle([...SNIPPETS]);
  // Paragraphs are dealt from a shuffled deck, so a lesson repeats one only after using all.
  const deck = faker.helpers.shuffle([...PARAGRAPHS]);
  let dealt = 0;
  const paragraph = () => fill(deck[dealt++ % deck.length] ?? '', values);
  for (const [i, title] of titles.entries()) {
    blocks.push(`## ${title}`);
    blocks.push(paragraph());
    if (faker.datatype.boolean()) blocks.push(paragraph());
    if (i % 2 === 0) {
      blocks.push(
        faker.helpers
          .arrayElements(BULLETS, faker.number.int({ min: 3, max: 5 }))
          .map((b) => `- ${b}`)
          .join('\n'),
      );
    }
    const snippet = snippets[i];
    if (snippet) {
      blocks.push(code(snippet));
      blocks.push(paragraph());
    }
    const second = snippets[titles.length + i];
    if (second && i % 3 === 1) {
      blocks.push(code(second));
      blocks.push(paragraph());
    }
    if (i === 2) blocks.push(faker.helpers.arrayElement(TIPS));
  }

  blocks.push('## Checklist');
  blocks.push(
    faker.helpers
      .arrayElements(BULLETS, 4)
      .map((b, i) => `${i + 1}. ${b}`)
      .join('\n'),
  );
  return blocks.join('\n\n');
}

/** Markdown of a quiz lesson: short questions, some of them about a code sample. */
export function quizContent(faker: Faker, module: PreviewModuleSeed): string {
  const blocks = [
    `Check your understanding of ${module.subject} before moving on. Answer each question in a sentence or two, then compare with the notes in the course repository. There is no time limit, and you can retake the quiz as often as you like.`,
  ];
  const snippets = faker.helpers.arrayElements(SNIPPETS, 4);
  for (const [i, snippet] of snippets.entries()) {
    blocks.push(`### Question ${i + 1}`);
    blocks.push('What does the following code do, and what would you change before shipping it?');
    blocks.push(code(snippet));
    blocks.push(
      faker.helpers
        .arrayElements(BULLETS, 3)
        .map((b, j) => `${String.fromCharCode(97 + j)}) ${b}`)
        .join('\n'),
    );
  }
  blocks.push(`### Question ${snippets.length + 1}`);
  blocks.push(
    fill(faker.helpers.arrayElement(PARAGRAPHS), {
      lesson: 'this module',
      subject: module.subject,
      minutes: '',
    }),
  );
  blocks.push('Do you agree? Give one example from your own project.');
  return blocks.join('\n\n');
}
