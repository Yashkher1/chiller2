import React, { useState, useEffect } from 'react';
import { pumpAPI, projectAPI } from '../utils/api';
import { toast } from 'sonner';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Plus, Trash2 } from 'lucide-react';

const PumpForm = ({ onSubmit, projectId }) => {
  const [formData, setFormData] = useState({
    name: '',
    water_flow: 0,
    pump_power: 0,
    pump_efficiency: 0,
    project_id: projectId,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>Pump Name</Label>
          <Input
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            data-testid="pump-name-input"
          />
        </div>
        <div>
          <Label>Water Flow (m³/hr)</Label>
          <Input
            type="number"
            step="0.1"
            value={formData.water_flow}
            onChange={(e) => setFormData({ ...formData, water_flow: parseFloat(e.target.value) })}
            required
            data-testid="pump-flow-input"
          />
        </div>
        <div>
          <Label>Pump Power (kW)</Label>
          <Input
            type="number"
            step="0.1"
            value={formData.pump_power}
            onChange={(e) => setFormData({ ...formData, pump_power: parseFloat(e.target.value) })}
            required
            data-testid="pump-power-input"
          />
        </div>
        <div>
          <Label>Efficiency (%)</Label>
          <Input
            type="number"
            step="0.1"
            value={formData.pump_efficiency}
            onChange={(e) => setFormData({ ...formData, pump_efficiency: parseFloat(e.target.value) })}
            required
            data-testid="pump-efficiency-input"
          />
        </div>
      </div>
      <Button type="submit" className="w-full" data-testid="save-pump-btn">
        Save Pump
      </Button>
    </form>
  );
};

const PumpCard = ({ pump, onDelete }) => {
  const getEfficiencyColor = (efficiency) => {
    if (efficiency >= 80) return 'text-success';
    if (efficiency >= 60) return 'text-warning';
    return 'text-danger';
  };

  return (
    <Card className="p-6" data-testid={`pump-card-${pump.id}`}>
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-lg font-heading font-semibold">{pump.name}</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelete(pump.id)}
          data-testid={`delete-pump-${pump.id}`}
        >
          <Trash2 size={16} className="text-danger" />
        </Button>
      </div>

      <div className="space-y-3">
        <div className="flex justify-between">
          <span className="text-sm text-muted-foreground">Flow Rate</span>
          <span className="font-mono font-semibold">{pump.water_flow} m³/hr</span>
        </div>
        <div className="flex justify-between">
          <span className="text-sm text-muted-foreground">Power</span>
          <span className="font-mono font-semibold">{pump.pump_power} kW</span>
        </div>
        <div className="flex justify-between">
          <span className="text-sm text-muted-foreground">Efficiency</span>
          <span className={`font-mono font-semibold ${getEfficiencyColor(pump.pump_efficiency)}`}>
            {pump.pump_efficiency}%
          </span>
        </div>
      </div>

      {/* Efficiency Bar */}
      <div className="mt-4">
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div
            className={`h-full ${
              pump.pump_efficiency >= 80
                ? 'bg-success'
                : pump.pump_efficiency >= 60
                ? 'bg-warning'
                : 'bg-danger'
            }`}
            style={{ width: `${Math.min(pump.pump_efficiency, 100)}%` }}
          />
        </div>
      </div>
    </Card>
  );
};

export const PumpsPage = () => {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [pumps, setPumps] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      fetchPumps(selectedProject);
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

  const fetchPumps = async (projectId) => {
    try {
      const response = await pumpAPI.list(projectId);
      setPumps(response.data);
    } catch (error) {
      toast.error('Failed to load pumps');
    }
  };

  const handleCreatePump = async (data) => {
    try {
      await pumpAPI.create(data);
      toast.success('Pump created successfully');
      fetchPumps(selectedProject);
      setShowForm(false);
    } catch (error) {
      toast.error('Failed to create pump');
    }
  };

  const handleDeletePump = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await pumpAPI.delete(id);
        toast.success('Pump deleted');
        fetchPumps(selectedProject);
      } catch (error) {
        toast.error('Failed to delete pump');
      }
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6" data-testid="pumps-page">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-heading font-bold">Pumps</h1>
        <div className="flex gap-4">
          <Select value={selectedProject} onValueChange={setSelectedProject}>
            <SelectTrigger className="w-64" data-testid="pump-project-selector">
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
          <Button onClick={() => setShowForm(!showForm)} data-testid="add-pump-btn">
            <Plus size={16} className="mr-2" />
            Add Pump
          </Button>
        </div>
      </div>

      {showForm && (
        <Card className="p-6">
          <PumpForm onSubmit={handleCreatePump} projectId={selectedProject} />
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pumps.map((pump) => (
          <PumpCard key={pump.id} pump={pump} onDelete={handleDeletePump} />
        ))}
      </div>

      {pumps.length === 0 && !showForm && (
        <div className="text-center py-12 text-muted-foreground">
          <p>No pumps found. Add your first pump to get started.</p>
        </div>
      )}
    </div>
  );
};
