# IDP System - Intelligent Document Processing Demo

A beautiful Next.js demo application showcasing an AI-powered Intelligent Document Processing system with rich graphics and interactive UX.

## Features

This demo implements three core workflows:

### 1. Document Queue (Operator Flow)
- **Drag & drop file upload** with real-time status updates
- **Document list view** with animated status badges
- **Status tracking**: Ingested → Processing → Classified → Action Required → Approved → Exported
- Click documents to review extracted data

### 2. Workbench Review Interface
- **Split-screen layout**: Original document on left, extracted data on right
- **Interactive field highlighting**: Click form fields to see their location in the document
- **Live form editing** with smooth animations
- **Confidence indicators** showing AI extraction accuracy
- **Approve & Export** functionality with toast notifications

### 3. Admin Template Manager
- **Template list** with version control
- **Visual training canvas** for defining extraction fields
- **Field type selection**: Text, Number, Date, Currency
- **Draw field boxes** on sample documents
- **Save and manage templates** with live updates

### 4. Analytics Dashboard
- **Interactive charts**: Bar charts, line charts, and pie charts
- **Key metrics**: Total documents, processing rate, accuracy, straight-through processing
- **Document volume tracking** over time
- **Processing efficiency breakdown**
- **Export log** with destination tracking
- **Filterable views** by document type and time period

## Tech Stack

- **Next.js 16** (App Router, no TypeScript)
- **Tailwind CSS** for styling
- **Framer Motion** for smooth animations and transitions
- **Recharts** for beautiful data visualizations
- **react-dropzone** for drag-and-drop file uploads
- **Lucide React** for consistent iconography
- **react-hot-toast** for elegant notifications

## Getting Started

1. **Install dependencies:**

```bash
npm install
```

2. **Run the development server:**

```bash
npm run dev
```

3. **Open your browser:**

Navigate to [http://localhost:3000](http://localhost:3000)

## Navigation

The app includes three main sections accessible via the top navigation:

- **Document Queue** (/) - Upload and manage documents
- **Template Manager** (/admin) - Configure extraction templates
- **Analytics** (/analytics) - View system performance and insights

## Demo Data

All data is hardcoded for demonstration purposes:
- Pre-populated document queue with various statuses
- Sample invoices, claim forms, and other document types
- Mock extracted data for the review interface
- Simulated analytics data with charts

## Interactive Features

- **Passive animations** on page load and interactions
- **Hover effects** on all interactive elements
- **Status transitions** simulated with timeouts
- **Real-time toast notifications** for user actions
- **Smooth page transitions** between views
- **Responsive design** for all screen sizes

## Project Structure

```
idp-demo/
├── app/
│   ├── page.js                 # Document Queue (Flow 1)
│   ├── review/[id]/page.js     # Workbench Review (Flow 1)
│   ├── admin/page.js           # Template Manager (Flow 2)
│   ├── analytics/page.js       # Analytics Dashboard (Flow 3)
│   └── layout.js               # Root layout with navigation
├── components/
│   └── Navigation.js           # Main navigation bar
└── public/                     # Static assets
```

## Key UX Highlights

- **Status visualization** with color-coded badges and icons
- **Split-screen review** with synchronized highlighting
- **Drag-and-drop uploads** with visual feedback
- **Rich data visualization** with interactive charts
- **Smooth animations** throughout the interface
- **Responsive design** that works on all devices

## License

This is a demo application for showcasing UX design patterns.
