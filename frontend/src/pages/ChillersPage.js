import React, { useState, useEffect } from 'react';
import { chillerAPI, projectAPI, ratedDataAPI } from '../utils/api';
import { toast } from 'sonner';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Plus, Trash2 } from 'lucide-react';

const ChillerForm = ({ onSubmit, initialData = null, projectId }) => {
  const [formData, setFormData] = useState(initialData || {
    name: '',
    evaporator: {
      entering_temp: 0,
      leaving_temp: 0,
      temp_difference: 0,
      saturation_temp: 0,
      approach: 0,
      water_flow: 0,
    },
    condenser: {
      entering_temp: 0,
      leaving_temp: 0,
      temp_difference: 0,
      saturation_temp: 0,
      approach: 0,
      water_flow: 0,
    },
    compressor: {
      load_percent: 0,
      input_power: 0,
    },
    project_id: projectId,
  });

  const handleChange = (section, field, value) => {
    if (section) {
      setFormData({
        ...formData,
        [section]: {
          ...formData[section],
          [field]: parseFloat(value) || 0,
        },
      });
    } else {
      setFormData({ ...formData, [field]: value });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <Label>Chiller Name</Label>
        <Input
          value={formData.name}
          onChange={(e) => handleChange(null, 'name', e.target.value)}
          placeholder="Chiller 1"
          required
          data-testid="chiller-name-input"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT: Evaporator */}
        <Card className="p-6">
          <h3 className="font-heading font-semibold mb-4">Evaporator</h3>
          <div className="space-y-4">
            <div>
              <Label>Entering Temp (°C)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.evaporator.entering_temp}
                onChange={(e) => handleChange('evaporator', 'entering_temp', e.target.value)}
                data-testid="evap-entering-temp"
              />
            </div>
            <div>
              <Label>Leaving Temp (°C)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.evaporator.leaving_temp}
                onChange={(e) => handleChange('evaporator', 'leaving_temp', e.target.value)}
                data-testid="evap-leaving-temp"
              />
            </div>
            <div>
              <Label>Temp Difference (ΔT)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.evaporator.temp_difference}
                onChange={(e) => handleChange('evaporator', 'temp_difference', e.target.value)}
                data-testid="evap-temp-diff"
              />
            </div>
            <div>
              <Label>Saturation Temp (°C)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.evaporator.saturation_temp}
                onChange={(e) => handleChange('evaporator', 'saturation_temp', e.target.value)}
                data-testid="evap-saturation-temp"
              />
            </div>
            <div>
              <Label>Approach (°C)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.evaporator.approach}
                onChange={(e) => handleChange('evaporator', 'approach', e.target.value)}
                data-testid="evap-approach"
              />
            </div>
            <div>
              <Label>Water Flow (m³/hr)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.evaporator.water_flow}
                onChange={(e) => handleChange('evaporator', 'water_flow', e.target.value)}
                required
                data-testid="evap-water-flow"
              />
            </div>
          </div>
        </Card>

        {/* RIGHT: Condenser */}
        <Card className="p-6">
          <h3 className="font-heading font-semibold mb-4">Condenser</h3>
          <div className="space-y-4">
            <div>
              <Label>Entering Temp (°C)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.condenser.entering_temp}
                onChange={(e) => handleChange('condenser', 'entering_temp', e.target.value)}
                data-testid="cond-entering-temp"
              />
            </div>
            <div>
              <Label>Leaving Temp (°C)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.condenser.leaving_temp}
                onChange={(e) => handleChange('condenser', 'leaving_temp', e.target.value)}
                data-testid="cond-leaving-temp"
              />
            </div>
            <div>
              <Label>Temp Difference (ΔT)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.condenser.temp_difference}
                onChange={(e) => handleChange('condenser', 'temp_difference', e.target.value)}
                data-testid="cond-temp-diff"
              />
            </div>
            <div>
              <Label>Saturation Temp (°C)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.condenser.saturation_temp}
                onChange={(e) => handleChange('condenser', 'saturation_temp', e.target.value)}
                data-testid="cond-saturation-temp"
              />
            </div>
            <div>
              <Label>Approach (°C)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.condenser.approach}
                onChange={(e) => handleChange('condenser', 'approach', e.target.value)}
                data-testid="cond-approach"
              />
            </div>
            <div>
              <Label>Water Flow (m³/hr)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.condenser.water_flow}
                onChange={(e) => handleChange('condenser', 'water_flow', e.target.value)}
                required
                data-testid="cond-water-flow"
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Compressor */}
      <Card className="p-6">
        <h3 className="font-heading font-semibold mb-4">Compressor</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Load (%)</Label>
            <Input
              type="number"
              step="0.1"
              value={formData.compressor.load_percent}
              onChange={(e) => handleChange('compressor', 'load_percent', e.target.value)}
              data-testid="compressor-load"
            />
          </div>
          <div>
            <Label>Input Power (kW)</Label>
            <Input
              type="number"
              step="0.1"
              value={formData.compressor.input_power}
              onChange={(e) => handleChange('compressor', 'input_power', e.target.value)}
              required
              data-testid="compressor-power"
            />
          </div>
        </div>
      </Card>

      <Button type="submit" className="w-full" data-testid="save-chiller-btn">
        Save Chiller
      </Button>
    </form>
  );
};

const ChillerCard = ({ chiller, onDelete }) => {
  return (
    <Card className="p-6" data-testid={`chiller-card-${chiller.id}`}>
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-lg font-heading font-semibold">{chiller.name}</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelete(chiller.id)}
          data-testid={`delete-chiller-${chiller.id}`}
        >
          <Trash2 size={16} className="text-danger" />
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-2xl font-mono font-bold text-accent">
            {chiller.cooling_capacity?.toFixed(1) || '--'}
          </p>
          <p className="text-xs text-muted-foreground">TR</p>
        </div>
        <div>
          <p className="text-2xl font-mono font-bold text-success">
            {chiller.cop?.toFixed(2) || '--'}
          </p>
          <p className="text-xs text-muted-foreground">COP</p>
        </div>
        <div>
          <p className="text-2xl font-mono font-bold text-warning">
            {chiller.kw_per_tr?.toFixed(3) || '--'}
          </p>
          <p className="text-xs text-muted-foreground">kW/TR</p>
        </div>
      </div>
    </Card>
  );
};

export const ChillersPage = () => {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [chillers, setChillers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      fetchChillers(selectedProject);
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

  const fetchChillers = async (projectId) => {
    try {
      const response = await chillerAPI.list(projectId);
      setChillers(response.data);
    } catch (error) {
      toast.error('Failed to load chillers');
    }
  };

  const handleCreateChiller = async (data) => {
    try {
      await chillerAPI.create(data);
      toast.success('Chiller created successfully');
      fetchChillers(selectedProject);
      setShowForm(false);
    } catch (error) {
      toast.error('Failed to create chiller');
    }
  };

  const handleDeleteChiller = async (id) => {
    if (window.confirm('Are you sure you want to delete this chiller?')) {
      try {
        await chillerAPI.delete(id);
        toast.success('Chiller deleted');
        fetchChillers(selectedProject);
      } catch (error) {
        toast.error('Failed to delete chiller');
      }
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6" data-testid="chillers-page">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-heading font-bold">Chillers</h1>
        <div className="flex gap-4">
          <Select value={selectedProject} onValueChange={setSelectedProject}>
            <SelectTrigger className="w-64" data-testid="chiller-project-selector">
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
          <Button onClick={() => setShowForm(!showForm)} data-testid="add-chiller-btn">
            <Plus size={16} className="mr-2" />
            Add Chiller
          </Button>
        </div>
      </div>

      {showForm && (
        <Card className="p-6">
          <ChillerForm onSubmit={handleCreateChiller} projectId={selectedProject} />
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {chillers.map((chiller) => (
          <ChillerCard key={chiller.id} chiller={chiller} onDelete={handleDeleteChiller} />
        ))}
      </div>

      {chillers.length === 0 && !showForm && (
        <div className="text-center py-12 text-muted-foreground">
          <p>No chillers found. Add your first chiller to get started.</p>
        </div>
      )}
    </div>
  );
};
