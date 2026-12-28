# AGENTS.md

This file provides guidance for AI coding agents working on this Headlamp plugin.

## Available Scripts

```bash
# Development
npm start              # Start development server watching for changes
npm run storybook      # Start Storybook for component development

# Build & Package
npm run build          # Build the plugin for production
npm run package        # Create a tarball of the plugin package

# Code Quality
npm run format         # Format code with prettier
npm run lint           # Lint code with eslint
npm run lint-fix       # Automatically fix linting issues
npm run tsc            # Type check code with TypeScript compiler

# Testing
npm run test                           # Run all tests with vitest
npm run test:watch                     # Run tests in watch mode
npm run test:coverage                  # Run tests with coverage report
npm run test src/components/.../test.tsx  # Run a single test file
npm run test -- --timeout=30000        # Run tests with 30s timeout for async
npm run test -- --reporter=verbose     # Run tests with verbose output

# Internationalization
npm run i18n            # Extract translatable strings
npm run i18n <locale>   # Add new locale (e.g., npm run i18n es)
```

## Development Workflow

1. Run `npm start` to watch for changes
2. Edit files in `src/`
3. Run `npm run tsc` to check for TypeScript errors
4. Run `npm run lint` to check for code quality issues
5. Run `npm run format` to format code
6. Run `npm run test` to run tests
7. Run `npm run build` to create production build

## Code Style Guidelines

### General Conventions
- Use TypeScript for all files (`.ts` or `.tsx`)
- Follow existing patterns in `src/components/` and `src/utils/`
- Keep components focused and modular
- Use functional components with React hooks

### Imports (Order: 1→4)
1. External React/React Router (`react`, `react-router-dom`)
2. Headlamp plugin imports (`@kinvolk/headlamp-plugin/lib`)
3. MUI/Third-party components
4. Internal project imports (relative paths)

```typescript
import React, { useCallback, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { NameValueTable, SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Paper from '@mui/material/Paper';
import { VPC_LABEL } from '../../constants';
import { pushClos } from '../../utils/displayClos';
```

### Naming Conventions
- **Components:** PascalCase (e.g., `VpcDetails`, `ResourceListView`)
- **Functions/Variables:** camelCase (e.g., `validateField`, `formValues`)
- **Constants:** UPPER_SNAKE_CASE (e.g., `VPC_LABEL`, `IGNORED_VALUE`)
- **Files:** kebab-case (utils), PascalCase (components), `<name>.test.tsx` (tests)

### Types
- Always define types for props, state, and function parameters
- Use interfaces for object shapes
- Avoid `any`; use `unknown` if type is truly unknown

```typescript
interface InputFieldConfig {
  id: string;
  label: string;
  type?: 'text' | 'number' | 'boolean' | 'select';
  required?: boolean;
  validation?: ValidationRule;
}
```

### Error Handling
- Use try-catch blocks for async operations
- Handle errors gracefully with user-friendly messages
- Use validation functions returning `{ isValid: boolean; message: string }`

## Testing
- Place tests in `__tests__` directories next to the code they test
- Use `@testing-library/react` and `@testing-library/jest-dom`
- Write tests in Chinese for consistency with validation messages
- Test both success and error cases

```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useFormValidation } from '../hooks/useForm';

describe('useFormValidation', () => {
  it('应验证必填字段拒绝空值', () => {
    const { validateField } = useFormValidation(mockFields, mockValidationRules);
    const error = validateField('name', '');
    expect(error).toBe('此字段不能为空');
  });
});
```

## Component Patterns
- Use `useTranslation` from `@kinvolk/headlamp-plugin/lib` for i18n
- Use Headlamp's `ResourceListView` for list views
- Use `CustomResourceDetails` for detail pages
- Follow CRUD patterns in existing components (e.g., `vpc.tsx`)

### Form Components
- Follow patterns in `src/components/common/Form/`
- Use provided hooks: `useForm`, `useFormValidation`, `useMultiRowForm`
- Define validation rules as functions returning `{ isValid: boolean; message: string }`

## Project Structure
```
src/
├── components/         # React components organized by feature
│   ├── common/        # Shared components (Form, Table)
│   ├── vpc/           # VPC-related components
│   ├── subnet/        # Subnet-related components
├── hooks/             # Custom React hooks
├── utils/             # Utility functions
├── constants/         # Application constants
├── types/             # TypeScript type definitions
└── __tests__/         # Test files (co-located)
```

### Key Directories
- `src/components/common/Form/` - Form components and validation hooks
- `src/components/*/details.tsx` - Detail view components
- `src/components/*/list.tsx` - List view components

## Resources
- **Examples:** `node_modules/@kinvolk/headlamp-plugin/examples/` (pod-counter, sidebar, details-view, tables, resource-charts)
- **Official Plugins:** `node_modules/@kinvolk/headlamp-plugin/official-plugins/` (cert-manager, flux, keda, karpenter, prometheus)
- **Docs:** https://headlamp.dev/docs/latest/development/api/
