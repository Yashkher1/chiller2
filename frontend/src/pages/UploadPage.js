import React, { useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { projectAPI, uploadAPI } from '../utils/api';
import { toast } from 'sonner';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle } from 'lucide-react';

const DropzoneArea = ({ onDrop, accept, label, testId }) => {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    multiple: false,
  });

  return (
    <div
      {...getRootProps()}
      className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
        isDragActive
          ? 'border-accent bg-accent/5'
          : 'border-border hover:border-accent hover:bg-accent/5'
      }`}
      data-testid={testId}
    >
      <input {...getInputProps()} />
      <Upload className="mx-auto mb-4 text-muted-foreground" size={48} strokeWidth={1.5} />
      {isDragActive ? (
        <p className="text-accent font-medium">Drop the file here...</p>
      ) : (
        <div>
          <p className="font-medium text-foreground mb-2">{label}</p>
          <p className="text-sm text-muted-foreground">
            Drag & drop Excel file here, or click to browse
          </p>
        </div>
      )}
    </div>
  );
};

const UploadTab = ({ title, onUpload, projectId, templateInfo }) => {
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);

  const handleDrop = async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return;
    if (!projectId) {
      toast.error('Please select a project first');
      return;
    }

    setUploading(true);
    setResult(null);

    try {
      const response = await onUpload(acceptedFiles[0], projectId);
      setResult({
        success: true,
        message: response.data.message,
        count: response.data.chillers?.length || response.data.pumps?.length || response.data.towers?.length,
      });
      toast.success(response.data.message);
    } catch (error) {
      setResult({
        success: false,
        message: error.response?.data?.detail || 'Upload failed',
      });
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Template Info */}
      <Card className="p-4 bg-accent/5 border-accent/20">
        <div className="flex items-start gap-3">
          <FileSpreadsheet className="text-accent mt-1" size={20} />
          <div>
            <p className="font-semibold text-sm mb-1">Expected Excel Format</p>
            <p className="text-xs text-muted-foreground">{templateInfo}</p>
          </div>
        </div>
      </Card>

      {/* Upload Area */}
      {uploading ? (
        <Card className="p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent mx-auto mb-4"></div>
          <p className="text-muted-foreground">Uploading and processing...</p>
        </Card>
      ) : (
        <DropzoneArea
          onDrop={handleDrop}
          accept={{ 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] }}
          label={`Upload ${title} Data`}
          testId={`upload-${title.toLowerCase().replace(/\s/g, '-')}`}
        />
      )}

      {/* Result */}
      {result && (
        <Card className={`p-6 ${result.success ? 'bg-success/5 border-success/20' : 'bg-danger/5 border-danger/20'}`}>
          <div className="flex items-start gap-3">
            {result.success ? (
              <CheckCircle className="text-success" size={24} />
            ) : (
              <AlertCircle className="text-danger" size={24} />
            )}
            <div>
              <p className="font-semibold mb-1">{result.success ? 'Upload Successful' : 'Upload Failed'}</p>
              <p className="text-sm text-muted-foreground">{result.message}</p>
              {result.count && (
                <p className="text-sm font-mono mt-2">
                  {result.count} record{result.count > 1 ? 's' : ''} imported
                </p>
              )}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export const UploadPage = () => {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjects();
  }, []);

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

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6" data-testid="upload-page">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-heading font-bold">Data Upload</h1>
          <p className="text-muted-foreground mt-1">Import equipment data from Excel files</p>
        </div>
        <Select value={selectedProject} onValueChange={setSelectedProject}>
          <SelectTrigger className="w-64" data-testid="upload-project-selector">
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

      {!selectedProject && (
        <Card className="p-6 text-center bg-warning/5 border-warning/20">
          <AlertCircle className="mx-auto mb-2 text-warning" size={32} />
          <p className="font-semibold">No Project Selected</p>
          <p className="text-sm text-muted-foreground mt-1">Please select a project to upload data</p>
        </Card>
      )}

      <Tabs defaultValue="chillers" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="chillers" data-testid="tab-chillers">
            Chillers
          </TabsTrigger>
          <TabsTrigger value="pumps" data-testid="tab-pumps">
            Pumps
          </TabsTrigger>
          <TabsTrigger value="towers" data-testid="tab-towers">
            Cooling Towers
          </TabsTrigger>
        </TabsList>

        <TabsContent value="chillers" className="mt-6">
          <UploadTab
            title="Chiller"
            onUpload={uploadAPI.chillers}
            projectId={selectedProject}
            templateInfo="Columns: Name, Evap_Entering_Temp, Evap_Leaving_Temp, Evap_Temp_Diff, Evap_Saturation_Temp, Evap_Approach, Evap_Water_Flow, Cond_Entering_Temp, Cond_Leaving_Temp, Cond_Temp_Diff, Cond_Saturation_Temp, Cond_Approach, Cond_Water_Flow, Compressor_Load, Input_Power"
          />
        </TabsContent>

        <TabsContent value="pumps" className="mt-6">
          <UploadTab
            title="Pump"
            onUpload={uploadAPI.pumps}
            projectId={selectedProject}
            templateInfo="Columns: Name, Water_Flow (m³/hr), Pump_Power (kW), Pump_Efficiency (%)"
          />
        </TabsContent>

        <TabsContent value="towers" className="mt-6">
          <UploadTab
            title="Cooling Tower"
            onUpload={uploadAPI.coolingTowers}
            projectId={selectedProject}
            templateInfo="Columns: Name, Water_Flow (m³/hr), Inlet_Temp (°C), Outlet_Temp (°C), Approach (°C), Fan_Power (kW)"
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};
