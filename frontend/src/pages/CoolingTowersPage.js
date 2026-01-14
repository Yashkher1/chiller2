import React, { useState, useEffect } from 'react';
import { coolingTowerAPI, projectAPI } from '../utils/api';
import { toast } from 'sonner';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Plus, Trash2 } from 'lucide-react';

const CoolingTowerForm = ({ onSubmit, projectId }) => {
  const [formData, setFormData] = useState({
    name: '',
    water_flow: 0,
    inlet_temp: 0,
    outlet_temp: 0,
    approach: 0,
    fan_power: 0,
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
          <Label>Tower Name</Label>
          <Input
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            data-testid="tower-name-input"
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
            data-testid="tower-flow-input"
          />
        </div>
        <div>
          <Label>Inlet Temp (°C)</Label>
          <Input
            type="number"
            step="0.1"
            value={formData.inlet_temp}
            onChange={(e) => setFormData({ ...formData, inlet_temp: parseFloat(e.target.value) })}
            required
            data-testid="tower-inlet-temp"
          />
        </div>
        <div>
          <Label>Outlet Temp (°C)</Label>
          <Input
            type="number"
            step="0.1"
            value={formData.outlet_temp}
            onChange={(e) => setFormData({ ...formData, outlet_temp: parseFloat(e.target.value) })}
            required
            data-testid="tower-outlet-temp"
          />
        </div>
        <div>
          <Label>Approach (°C)</Label>
          <Input
            type="number"
            step="0.1"
            value={formData.approach}
            onChange={(e) => setFormData({ ...formData, approach: parseFloat(e.target.value) })}
            required
            data-testid="tower-approach"
          />
        </div>
        <div>
          <Label>Fan Power (kW)</Label>
          <Input
            type="number"
            step="0.1"
            value={formData.fan_power}
            onChange={(e) => setFormData({ ...formData, fan_power: parseFloat(e.target.value) })}
            required
            data-testid="tower-fan-power"
          />
        </div>
      </div>
      <Button type="submit" className="w-full" data-testid="save-tower-btn">
        Save Cooling Tower
      </Button>
    </form>
  );
};

const CoolingTowerCard = ({ tower, onDelete }) => {
  return (
    <Card className="p-6" data-testid={`tower-card-${tower.id}`}>
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-lg font-heading font-semibold">{tower.name}</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelete(tower.id)}
          data-testid={`delete-tower-${tower.id}`}
        >
          <Trash2 size={16} className="text-danger" />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="text-center p-3 bg-secondary rounded-lg">
          <p className="text-2xl font-mono font-bold text-accent">
            {tower.heat_rejection?.toFixed(1) || '--'}
          </p>
          <p className="text-xs text-muted-foreground">Heat Rejection (kW)</p>
        </div>
        <div className="text-center p-3 bg-secondary rounded-lg">
          <p className="text-2xl font-mono font-bold text-success">
            {tower.efficiency?.toFixed(1) || '--'}
          </p>
          <p className="text-xs text-muted-foreground">Efficiency</p>
        </div>
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Flow Rate</span>
          <span className="font-mono">{tower.water_flow} m³/hr</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Inlet Temp</span>
          <span className="font-mono">{tower.inlet_temp}°C</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Outlet Temp</span>
          <span className="font-mono">{tower.outlet_temp}°C</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Approach</span>
          <span className="font-mono">{tower.approach}°C</span>
        </div>
      </div>
    </Card>
  );
};

export const CoolingTowersPage = () => {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [towers, setTowers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      fetchTowers(selectedProject);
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

  const fetchTowers = async (projectId) => {
    try {
      const response = await coolingTowerAPI.list(projectId);
      setTowers(response.data);
    } catch (error) {
      toast.error('Failed to load cooling towers');
    }
  };

  const handleCreateTower = async (data) => {
    try {
      await coolingTowerAPI.create(data);
      toast.success('Cooling tower created successfully');
      fetchTowers(selectedProject);
      setShowForm(false);
    } catch (error) {
      toast.error('Failed to create cooling tower');
    }
  };

  const handleDeleteTower = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await coolingTowerAPI.delete(id);
        toast.success('Cooling tower deleted');
        fetchTowers(selectedProject);
      } catch (error) {
        toast.error('Failed to delete cooling tower');
      }
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6" data-testid="cooling-towers-page">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-heading font-bold">Cooling Towers</h1>
        <div className="flex gap-4">
          <Select value={selectedProject} onValueChange={setSelectedProject}>
            <SelectTrigger className="w-64" data-testid="tower-project-selector">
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
          <Button onClick={() => setShowForm(!showForm)} data-testid="add-tower-btn">
            <Plus size={16} className="mr-2" />
            Add Cooling Tower
          </Button>
        </div>
      </div>

      {showForm && (
        <Card className="p-6">
          <CoolingTowerForm onSubmit={handleCreateTower} projectId={selectedProject} />
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {towers.map((tower) => (
          <CoolingTowerCard key={tower.id} tower={tower} onDelete={handleDeleteTower} />
        ))}
      </div>

      {towers.length === 0 && !showForm && (
        <div className="text-center py-12 text-muted-foreground">
          <p>No cooling towers found. Add your first tower to get started.</p>
        </div>
      )}
    </div>
  );
};
