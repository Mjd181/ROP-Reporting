# CDR Reporting System

A modern React-based Call Detail Record (CDR) reporting and analytics dashboard connected to DataMart database with a beautiful dark theme UI.

## 🗄️ Database Connections

This application supports multiple database connections:

### SQL Server DataMart
- **Host**: `10.14.25.100`
- **Port**: `30002`
- **Database**: `DataMart`
- **Username**: `majid_alhabsi2`

### PostgreSQL/Greenplum
- **Host**: `localhost` (configurable)
- **Port**: `5432` (configurable)
- **Database**: `postgres` (configurable)
- **Username**: `postgres` (configurable)

The system automatically tries to connect to both databases and allows switching between them via the Database Management interface.

## Features

- 🔐 **Authentication System** - Secure login with multiple user roles
- 📊 **Dashboard** - Real-time metrics and key performance indicators
- 📋 **CDR Records** - Comprehensive call detail record management with SQL queries
- 📈 **Analytics** - Interactive charts and data visualization
- 📄 **Reports** - Generate and manage various report types
- 🗄️ **Database Management** - Switch between SQL Server and PostgreSQL/Greenplum
- 🎨 **Modern UI** - Beautiful dark theme with Tailwind CSS
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile

## Demo Credentials

Use any of these credentials to log in:

- **Admin**: `admin` / `Oman123` (majid.habsi@vodafone.om)
- **Demo**: `demo` / `demo123`
- **Operator**: `operator` / `operator123`
- **Manager**: `manager` / `manager123`

## Getting Started

### Prerequisites

- Node.js (version 14 or higher)
- npm or yarn
- Access to DataMart database at `10.14.25.100:30002`

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd cdr-reporting-system
```

2. Install frontend dependencies:
```bash
npm install
```

3. Install backend dependencies:
```bash
cd server
npm install
cd ..
```

4. Start the backend server:
```bash
cd server
npm start
```

5. In a new terminal, start the frontend development server:
```bash
npm start
```

6. Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

### Environment Variables

Create a `.env.local` file in the root directory with your database credentials:

```env
# Frontend Configuration
REACT_APP_DB_USER=majid_alhabsi2
REACT_APP_DB_PASSWORD=4mf1iwhcplQLEGkRTBOv
REACT_APP_API_URL=http://localhost:3001/api

# Backend SQL Server Configuration
DB_USER=majid_alhabsi2
DB_PASSWORD=4mf1iwhcplQLEGkRTBOv

# Backend PostgreSQL/Greenplum Configuration
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=postgres
PG_USER=postgres
PG_PASSWORD=your_password
PG_SSL=false
```

## Project Structure

```
src/
├── components/
│   ├── Login.tsx          # Authentication component
│   ├── Dashboard.tsx      # Main dashboard with metrics
│   ├── CDRTable.tsx       # Call detail records table
│   ├── Analytics.tsx      # Analytics and charts
│   └── Reports.tsx        # Report generation and management
├── App.tsx               # Main application component
├── index.tsx             # Application entry point
└── index.css             # Global styles and Tailwind imports
```

## Technologies Used

- **React 18** - Modern React with hooks
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Beautiful icon library
- **Create React App** - React development environment

## Available Scripts

- `npm start` - Runs the app in development mode
- `npm build` - Builds the app for production
- `npm test` - Launches the test runner
- `npm eject` - Ejects from Create React App (one-way operation)

## Features Breakdown

### Dashboard
- Real-time metrics display
- Call volume trends
- Recent activity feed
- Quick action buttons

### CDR Records
- Searchable and filterable call records
- Detailed call information
- Export functionality
- Pagination support

### Analytics
- Interactive charts (volume and revenue)
- Call type distribution
- Top called numbers
- Performance metrics

### Reports
- Multiple report templates
- Custom report generation
- Multiple export formats (PDF, CSV, Excel)
- Report status tracking

## Customization

### Styling
The application uses Tailwind CSS for styling. You can customize the theme by modifying `tailwind.config.js`.

### Data
Currently, the application uses mock data. To connect to a real backend:
1. Replace mock data in components with API calls
2. Implement proper authentication
3. Add error handling for API requests

### Adding New Features
1. Create new components in the `src/components/` directory
2. Add new routes in `App.tsx`
3. Update the navigation tabs as needed

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support or questions, please open an issue in the repository.
