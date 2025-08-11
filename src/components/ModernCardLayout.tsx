import { BarChart3, Clock, Lightbulb, Orbit, TrendingUp, Users, Zap } from 'lucide-react';
import React from 'react';

interface CardProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  chart?: boolean;
  people?: boolean;
  className?: string;
}

const Card: React.FC<CardProps> = ({ title, description, icon, chart, people, className }) => (
  <div className={`p-8 bg-white rounded-[2rem] shadow-xl flex flex-col items-start space-y-4 md:space-y-6 ${className || ''}`}>
    {icon && (
      <div className="bg-gray-100 p-4 rounded-full shadow-inner-md">
        {icon}
      </div>
    )}
    {chart && (
      <div className="flex items-end h-32 w-full justify-center space-x-4">
        {/* Bar Chart Mockup */}
        <div className="flex flex-col items-center">
          <div className="text-xs text-gray-500 mb-1">80% Automation</div>
          <div className="h-24 w-10 bg-gray-200 rounded-lg"></div>
        </div>
        <div className="flex flex-col items-center">
          <div className="text-xs text-gray-500 mb-1">95% Efficiency</div>
          <div className="h-20 w-10 bg-gray-200 rounded-lg"></div>
        </div>
      </div>
    )}
    {people && (
      <div className="flex items-center justify-center w-full relative h-32">
        <div className="relative w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center shadow-inner">
          <Orbit className="w-12 h-12 text-gray-800" />
        </div>
        <div className="absolute left-0 top-1/2 -translate-y-1/2 transform">
          <Users className="w-10 h-10 text-gray-400" />
        </div>
        <div className="absolute right-0 top-1/2 -translate-y-1/2 transform">
          <Users className="w-10 h-10 text-gray-400" />
        </div>
      </div>
    )}
    
    <div className="text-2xl font-bold text-gray-800">{title}</div>
    <p className="text-gray-500">{description}</p>
  </div>
);

interface FeatureTagProps {
  text: string;
  icon: React.ReactNode;
}

const FeatureTag: React.FC<FeatureTagProps> = ({ text, icon }) => (
  <div className="px-5 py-2 bg-white rounded-full shadow-md flex items-center space-x-2 text-gray-600 text-sm font-medium">
    {icon}
    <span>{text}</span>
  </div>
);

interface ModernCardLayoutProps {
  title?: string;
  subtitle?: string;
  children?: React.ReactNode;
  showDefaultCards?: boolean;
}

const ModernCardLayout: React.FC<ModernCardLayoutProps> = ({ 
  title = "Why Choose Us", 
  subtitle = "Benefits",
  children,
  showDefaultCards = false 
}) => {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-7xl w-full mx-auto p-8 md:p-12 lg:p-20 bg-gray-100 rounded-[2.5rem] shadow-2xl space-y-12">
        {/* Header Section */}
        <div className="text-center space-y-4">
          <span className="inline-block px-4 py-1 text-xs text-gray-600 bg-white rounded-full shadow-sm font-semibold tracking-wide uppercase">
            {subtitle}
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight">
            {title}
          </h1>
        </div>

        {/* Custom Content or Default Cards */}
        {children ? (
          children
        ) : showDefaultCards ? (
          <>
            {/* Main Feature Cards */}
            <div className="grid md:grid-cols-3 gap-8">
              <Card
                title="Real-Time Analytics"
                description="Stay ahead with accurate, real-time performance tracking."
                icon={<Clock className="w-8 h-8 text-gray-800" />}
              />
              <Card
                title="AI-Driven Growth"
                description="Make smarter moves with accurate, real-time business insights."
                chart={true}
              />
              <Card
                title="Sync in real time"
                description="Connect with your team instantly to track progress and updates."
                people={true}
              />
            </div>

            {/* Feature Tags Section */}
            <div className="flex flex-wrap justify-center gap-4 mt-12">
              <FeatureTag text="Real-Time Insights" icon={<Lightbulb className="w-4 h-4" />} />
              <FeatureTag text="Automation" icon={<BarChart3 className="w-4 h-4" />} />
              <FeatureTag text="Data-Driven Decisions" icon={<TrendingUp className="w-4 h-4" />} />
              <FeatureTag text="Faster Innovation" icon={<Zap className="w-4 h-4" />} />
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};

export default ModernCardLayout;
export { Card, FeatureTag };
