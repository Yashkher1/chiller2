import React, { useState, useEffect } from 'react';
import { dashboardAPI, projectAPI, aiAPI } from '../utils/api';
import { toast } from 'sonner';
import {
  Activity,
  Zap,
  TrendingDown,
  DollarSign,
  Leaf,
  AlertTriangle,
  Lightbulb,
} from 'lucide-react';
import { Card } from '../components/ui/card';
import GaugeComponent from 'react-gauge-component';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Button } from '../components/ui/button';

const KPICard = ({ title, value, unit, icon: Icon, trend, color = 'accent' }) => {
  return (
    <Card className="p-6" data-testid={`kpi-${title.toLowerCase().replace(/\s/g, '-')}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-muted-foreground mb-2">{title}</p>
          <p className={`text-3xl font-mono font-bold text-${color}`}>
            {value !== null && value !== undefined ? value : '--'}
            {unit && <span className="text-xl ml-1">{unit}</span>}
          </p>
          {trend && (
            <p className="text-xs text-muted-foreground mt-2">
              {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% vs baseline
            </p>
          )}
        </div>
        {Icon && (
          <div className={`p-3 rounded-lg bg-${color}/10`}>
            <Icon className={`text-${color}`} size={24} strokeWidth={1.5} />
          </div>
        )}
      </div>
    </Card>
  );
};

const SimpleGauge = ({ value, label, max = 100, unit = '' }) => {
  const safeValue = Math.min(Math.max(value || 0, 0), max);
  const percentage = (safeValue / max) * 100;

  return (
    <Card className="p-6 text-center" data-testid={`gauge-${label.toLowerCase().replace(/\s/g, '-')}`}>
      <div className="relative">
        <GaugeComponent
          type="radial"
          arc={{
            width: 0.2,
            padding: 0.005,
            cornerRadius: 1,
            subArcs: [
              { limit: (60 / 100) * max, color: '#10B981', showTick: true },
              { limit: (80 / 100) * max, color: '#F59E0B', showTick: true },
              { limit: max, color: '#EF4444', showTick: true },
            ],
          }}
          pointer={{
            type: 'needle',
            color: '#0F172A',
            width: 8,
          }}
          labels={{
            valueLabel: {
              formatTextValue: (val) => `${val.toFixed(2)}`,
              style: { fontSize: '32px', fill: '#0F172A', fontFamily: 'JetBrains Mono' },
            },
            tickLabels: {
              type: 'outer',
              ticks: [{ value: 0 }, { value: max / 2 }, { value: max }],
            },
          }}
          value={safeValue}
          minValue={0}
          maxValue={max}
        />
      </div>
      <p className="mt-4 font-heading font-semibold text-foreground">{label}</p>
      <p className="text-sm text-muted-foreground">{unit}</p>
    </Card>
  );
};

const CarbonCounter = ({ co2Reduction, equivalentTrees }) => {
  return (
    <Card className="p-6 bg-success/5" data-testid="carbon-counter">
      <div className="flex items-center gap-3 mb-4">
        <Leaf className="text-success" size={32} strokeWidth={1.5} />
        <div>
          <h3 className="text-lg font-heading font-semibold text-foreground">
            Environmental Impact
          </h3>
          <p className="text-sm text-muted-foreground">Annual CO₂ Reduction</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mt-6">
        <div className="text-center p-4 bg-surface rounded-lg border border-border">
          <p className="text-3xl font-mono font-bold text-success">
            {co2Reduction?.toFixed(2) || '0.00'}
          </p>
          <p className="text-sm text-muted-foreground mt-1">tCO₂/year</p>
        </div>
        <div className="text-center p-4 bg-surface rounded-lg border border-border">
          <p className="text-3xl font-mono font-bold text-success">
            {equivalentTrees || 0}
          </p>
          <p className="text-sm text-muted-foreground mt-1">Equivalent Trees</p>
        </div>
      </div>
    </Card>
  );
};

const AIInsights = ({ projectId }) => {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);

  const analyzePerformance = async () => {
    setLoading(true);
    try {
      const response = await aiAPI.analyze(projectId, 'general');
      setInsights(response.data);
    } catch (error) {
      toast.error('Failed to generate AI insights');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-6" data-testid="ai-insights-card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Lightbulb className="text-warning" size={24} strokeWidth={1.5} />
          <h3 className="text-lg font-heading font-semibold">AI-Powered Insights</h3>
        </div>
        <Button
          onClick={analyzePerformance}
          disabled={loading}
          size="sm"
          data-testid="generate-insights-btn"
        >
          {loading ? 'Analyzing...' : 'Generate Insights'}
        </Button>
      </div>

      {insights ? (
        <div className="space-y-4">
          {/* Key Insights */}
          {insights.insights && insights.insights.length > 0 && (
            <div>
              <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                <AlertTriangle size={16} className="text-warning" />
                Key Issues
              </h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {insights.insights.slice(0, 3).map((insight, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-warning">•</span>
                    <span>{insight}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Recommendations */}
          {insights.recommendations && insights.recommendations.length > 0 && (
            <div className="pt-4 border-t border-border">
              <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                <Lightbulb size={16} className="text-accent" />
                Recommendations
              </h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {insights.recommendations.slice(0, 3).map((rec, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-accent">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-8">
          Click "Generate Insights" to get AI-powered performance analysis
        </p>
      )}
    </Card>
  );
};

export const DashboardPage = () => {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [kpis, setKPIs] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      fetchKPIs(selectedProject);
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const response = await projectAPI.list();
      setProjects(response.data);
      if (response.data.length > 0) {
        setSelectedProject(response.data[0].id);
      }
    } catch (error) {
      toast.error('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const fetchKPIs = async (projectId) => {
    try {
      const response = await dashboardAPI.getKPIs(projectId);
      setKPIs(response.data);
    } catch (error) {
      console.error('Failed to load KPIs:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-heading font-bold mb-4">No Projects Found</h2>
        <p className="text-muted-foreground mb-6">Create a project to get started</p>
        <Button data-testid="create-project-btn">Create Project</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="dashboard-page">
      {/* Project Selector */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-heading font-bold text-foreground">Plant Dashboard</h1>
        <div className="w-64">
          <Select value={selectedProject} onValueChange={setSelectedProject}>
            <SelectTrigger data-testid="project-selector">
              <SelectValue placeholder="Select Project" />
            </SelectTrigger>
            <SelectContent>
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id}>
                  {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPI Grid - Bento Style */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard
          title="Plant Efficiency"
          value={kpis?.average_kw_per_tr?.toFixed(3)}
          unit="kW/TR"
          icon={Activity}
          color="accent"
        />
        <KPICard
          title="Total Energy"
          value={kpis?.total_energy_consumption ? (kpis.total_energy_consumption / 1000).toFixed(1) : null}
          unit="MWh/yr"
          icon={Zap}
          color="warning"
        />
        <KPICard
          title="Efficiency vs Baseline"
          value={kpis?.plant_efficiency?.toFixed(1)}
          unit="%"
          icon={TrendingDown}
          color="success"
        />
        <KPICard
          title="Cost Savings"
          value={kpis?.cost_savings ? (kpis.cost_savings / 1000).toFixed(1) : null}
          unit="K $/yr"
          icon={DollarSign}
          color="success"
        />
      </div>

      {/* Equipment Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 text-center" data-testid="chillers-count">
          <p className="text-5xl font-mono font-bold text-accent">{kpis?.total_chillers || 0}</p>
          <p className="text-sm text-muted-foreground mt-2">Active Chillers</p>
        </Card>
        <Card className="p-6 text-center" data-testid="pumps-count">
          <p className="text-5xl font-mono font-bold text-accent">{kpis?.total_pumps || 0}</p>
          <p className="text-sm text-muted-foreground mt-2">Pumps</p>
        </Card>
        <Card className="p-6 text-center" data-testid="towers-count">
          <p className="text-5xl font-mono font-bold text-accent">{kpis?.total_cooling_towers || 0}</p>
          <p className="text-sm text-muted-foreground mt-2">Cooling Towers</p>
        </Card>
      </div>

      {/* Gauges */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SimpleGauge
          value={kpis?.average_kw_per_tr || 0}
          label="Plant kW/TR"
          max={2.0}
          unit="Lower is better"
        />
        <SimpleGauge
          value={((kpis?.total_chillers || 0) / 5) * 100}
          label="Chiller Loading"
          max={100}
          unit="Percentage"
        />
        <SimpleGauge
          value={kpis?.plant_efficiency || 0}
          label="Efficiency"
          max={100}
          unit="vs Baseline"
        />
      </div>

      {/* Carbon Counter & AI Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CarbonCounter
          co2Reduction={kpis?.co2_reduction}
          equivalentTrees={kpis?.equivalent_trees}
        />
        <AIInsights projectId={selectedProject} />
      </div>
    </div>
  );
};
