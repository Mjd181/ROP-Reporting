const path = require('path');

// Server configuration based on environment
const config = {
  // Development configuration
  development: {
    port: process.env.PORT || 3000,
    host: process.env.HOST || 'localhost',
    cors: {
      origin: ['http://localhost:3000', 'http://localhost:3001'],
      credentials: true
    },
    database: {
      host: process.env.PG_HOST || 'localhost',
      port: process.env.PG_PORT || 5432,
      database: process.env.PG_DATABASE || 'datamart',
      user: process.env.PG_USER || 'majid_alhabsi2',
      password: process.env.PG_PASSWORD || '4mf1iwhcplQLEGkRTBOv',
      ssl: process.env.PG_SSL === 'true',
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000
    },
    logging: {
      level: 'debug',
      file: path.join(__dirname, '../../logs/app.log'),
      maxSize: '10m',
      maxFiles: '5'
    },
    upload: {
      maxFileSize: 50 * 1024 * 1024, // 50MB
      allowedTypes: ['.xlsx', '.xls', '.csv'],
      uploadDir: path.join(__dirname, '../../uploads')
    },
    security: {
      rateLimit: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 100 // limit each IP to 100 requests per windowMs
      },
      helmet: {
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false
      }
    }
  },

  // Production configuration
  production: {
    port: process.env.PORT || 3000,
    host: process.env.HOST || '0.0.0.0',
    cors: {
      origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : ['http://localhost:3000'],
      credentials: true
    },
    database: {
      host: process.env.PG_HOST || 'localhost',
      port: process.env.PG_PORT || 5432,
      database: process.env.PG_DATABASE || 'datamart',
      user: process.env.PG_USER || 'majid_alhabsi2',
      password: process.env.PG_PASSWORD || '4mf1iwhcplQLEGkRTBOv',
      ssl: process.env.PG_SSL === 'true',
      max: 50,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000
    },
    logging: {
      level: 'info',
      file: path.join(__dirname, '../../logs/app.log'),
      maxSize: '100m',
      maxFiles: '10'
    },
    upload: {
      maxFileSize: 100 * 1024 * 1024, // 100MB
      allowedTypes: ['.xlsx', '.xls', '.csv'],
      uploadDir: path.join(__dirname, '../../uploads')
    },
    security: {
      rateLimit: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 50 // limit each IP to 50 requests per windowMs in production
      },
      helmet: {
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'"],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            frameSrc: ["'none'"]
          }
        },
        crossOriginEmbedderPolicy: false
      }
    }
  },

  // Test configuration
  test: {
    port: process.env.PORT || 3001,
    host: 'localhost',
    cors: {
      origin: ['http://localhost:3001'],
      credentials: true
    },
    database: {
      host: process.env.TEST_DB_HOST || 'localhost',
      port: process.env.TEST_DB_PORT || 5432,
      database: process.env.TEST_DB_NAME || 'datamart_test',
      user: process.env.TEST_DB_USER || 'majid_alhabsi2',
      password: process.env.TEST_DB_PASSWORD || '4mf1iwhcplQLEGkRTBOv',
      ssl: false,
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 1000
    },
    logging: {
      level: 'error',
      file: path.join(__dirname, '../../logs/test.log'),
      maxSize: '1m',
      maxFiles: '2'
    },
    upload: {
      maxFileSize: 10 * 1024 * 1024, // 10MB
      allowedTypes: ['.xlsx', '.xls', '.csv'],
      uploadDir: path.join(__dirname, '../../uploads/test')
    },
    security: {
      rateLimit: {
        windowMs: 15 * 60 * 1000,
        max: 1000
      },
      helmet: {
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false
      }
    }
  }
};

// Get current environment
const env = process.env.NODE_ENV || 'development';

// Export configuration for current environment
module.exports = config[env] || config.development;
