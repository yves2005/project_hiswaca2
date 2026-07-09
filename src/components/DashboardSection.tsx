/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import WeatherWidget from "./WeatherWidget";
import { dbService } from "../services/db";
import { DocumentMeta, Announcement, SurveyRecord } from "../types";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  AreaChart, Area
} from 'recharts';

export default function DashboardSection() {
  const [docs, setDocs] = useState<DocumentMeta[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [surveys, setSurveys] = useState<SurveyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileChartTab, setMobileChartTab] = useState('performance');

  useEffect(() => {
    const unsubDocs = dbService.subscribeToDocuments(setDocs);
    const unsubAnn = dbService.subscribeToAnnouncements(setAnnouncements);
    const unsubSurveys = dbService.subscribeToSurveys(setSurveys);
    
    setLoading(false);

    return () => {
      unsubDocs();
      unsubAnn();
      unsubSurveys();
    };
  }, []);

  const stats = {
    docs: docs.length,
    announcements: announcements.length,
    surveys: surveys.length,
    validatedSurveys: surveys.filter(s => s.status === 'validated').length
  };

  const surveyData = [
    { name: 'Cibles', value: surveys.reduce((acc, s) => acc + s.householdsTargeted, 0) },
    { name: 'Enquêtés', value: surveys.reduce((acc, s) => acc + s.householdsSurveyed, 0) },
    { name: 'Validés', value: stats.validatedSurveys }
  ];

  const COLORS = ['#6366F1', '#10B981', '#F59E0B'];

  const zones = ['Nord', 'Sud', 'Est', 'Ouest'];
  const dataByZone = zones.map(zone => {
    const zoneSurveys = surveys.filter(s => s.zone === zone);
    const targeted = zoneSurveys.reduce((acc, s) => acc + s.householdsTargeted, 0);
    const surveyed = zoneSurveys.reduce((acc, s) => acc + s.householdsSurveyed, 0);
    const participationRate = targeted > 0 ? Math.round((surveyed / targeted) * 100) : 0;
    
    const recentActivitiesCount = zoneSurveys.filter(s => {
      const daysDiff = (new Date().getTime() - new Date(s.createdAt).getTime()) / (1000 * 3600 * 24);
      return daysDiff <= 30;
    }).length;

    return {
      name: zone,
      participation: participationRate,
      activities: recentActivitiesCount,
    };
  });

  return (
    <div className="p-1 d-flex flex-column h-100 overflow-y-auto">
      <div className="mb-4">
        <h3 className="h5 text-dark font-weight-bold mb-1">
          <i className="fa-solid fa-gauge-high text-primary me-2"></i>Tableau de Bord Intégré HISWACA
        </h3>
        <p className="text-secondary small mb-0">Vue d'ensemble des indicateurs clés et conditions opérationnelles en temps réel.</p>
      </div>

      {/* KPI Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="card border-0 shadow-sm p-2 p-md-3 bg-white h-100" style={{ borderRadius: "16px" }}>
            <div className="d-flex align-items-center gap-2 gap-md-3">
              <div className="bg-primary bg-opacity-10 p-2 p-md-2.5 rounded-3">
                <i className="fa-solid fa-square-poll-vertical text-primary"></i>
              </div>
              <div>
                <h4 className="h6 font-weight-bold mb-0">{stats.surveys}</h4>
                <p className="text-secondary text-xxs mb-0">Districts</p>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border-0 shadow-sm p-2 p-md-3 bg-white h-100" style={{ borderRadius: "16px" }}>
            <div className="d-flex align-items-center gap-2 gap-md-3">
              <div className="bg-success bg-opacity-10 p-2 p-md-2.5 rounded-3">
                <i className="fa-solid fa-check-double text-success"></i>
              </div>
              <div>
                <h4 className="h6 font-weight-bold mb-0">{stats.validatedSurveys}</h4>
                <p className="text-secondary text-xxs mb-0">Validés</p>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border-0 shadow-sm p-2 p-md-3 bg-white h-100" style={{ borderRadius: "16px" }}>
            <div className="d-flex align-items-center gap-2 gap-md-3">
              <div className="bg-info bg-opacity-10 p-2 p-md-2.5 rounded-3">
                <i className="fa-solid fa-file-lines text-info"></i>
              </div>
              <div>
                <h4 className="h6 font-weight-bold mb-0">{stats.docs}</h4>
                <p className="text-secondary text-xxs mb-0">Documents</p>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border-0 shadow-sm p-2 p-md-3 bg-white h-100" style={{ borderRadius: "16px" }}>
            <div className="d-flex align-items-center gap-2 gap-md-3">
              <div className="bg-warning bg-opacity-10 p-2 p-md-2.5 rounded-3">
                <i className="fa-solid fa-bullhorn text-warning"></i>
              </div>
              <div>
                <h4 className="h6 font-weight-bold mb-0">{stats.announcements}</h4>
                <p className="text-secondary text-xxs mb-0">Annonces</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Chart Navigation */}
      <div className="d-block d-md-none mb-3">
        <h6 className="font-weight-bold text-dark mb-2 text-sm">Visualisations</h6>
        <div className="d-flex overflow-auto gap-2 pb-2" style={{ whiteSpace: "nowrap" }}>
          <button 
            onClick={() => setMobileChartTab('performance')} 
            className={`btn btn-sm rounded-pill font-weight-medium ${mobileChartTab === 'performance' ? 'btn-primary' : 'btn-light border text-secondary'}`}
          >
            Performance
          </button>
          <button 
            onClick={() => setMobileChartTab('participation')} 
            className={`btn btn-sm rounded-pill font-weight-medium ${mobileChartTab === 'participation' ? 'btn-indigo text-white' : 'btn-light border text-secondary'}`}
            style={mobileChartTab === 'participation' ? {backgroundColor: '#6366F1', borderColor: '#6366F1'} : {}}
          >
            Participation
          </button>
          <button 
            onClick={() => setMobileChartTab('activities')} 
            className={`btn btn-sm rounded-pill font-weight-medium ${mobileChartTab === 'activities' ? 'btn-success' : 'btn-light border text-secondary'}`}
          >
            Activités
          </button>
        </div>
      </div>

      <div className="row g-4 mb-4">
        {/* Performance Chart */}
        <div className={`col-lg-5 order-2 order-md-1 ${mobileChartTab !== 'performance' ? 'd-none d-md-block' : ''}`}>
          <div className="card border-0 shadow-sm p-3 p-md-4 bg-white h-100" style={{ borderRadius: "20px" }}>
            <h6 className="font-weight-bold text-dark mb-4 d-flex align-items-center gap-2">
              <i className="fa-solid fa-chart-simple text-primary"></i>
              Performance Globale de Collecte
            </h6>
            <div style={{ height: "240px", width: "100%" }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={surveyData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 12, fill: '#64748b', fontWeight: 'bold' }} 
                  />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={32}>
                    {surveyData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 pt-3 border-top text-center">
              <div className="row">
                <div className="col-4 border-end">
                  <div className="text-secondary text-xxs font-weight-bold text-uppercase mb-1">Total Cible</div>
                  <div className="h6 mb-0 font-weight-bold text-indigo">{surveyData[0].value}</div>
                </div>
                <div className="col-4 border-end">
                  <div className="text-secondary text-xxs font-weight-bold text-uppercase mb-1">Réalisé</div>
                  <div className="h6 mb-0 font-weight-bold text-emerald">{surveyData[1].value}</div>
                </div>
                <div className="col-4">
                  <div className="text-secondary text-xxs font-weight-bold text-uppercase mb-1">% Couv.</div>
                  <div className="h6 mb-0 font-weight-bold text-amber">
                    {surveyData[0].value > 0 ? Math.round((surveyData[1].value / surveyData[0].value) * 100) : 0}%
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Announcements Preview */}
        <div className="col-lg-7 order-5 order-md-2">
          <div className="card border-0 shadow-sm p-3 p-md-4 bg-white h-100" style={{ borderRadius: "20px" }}>
            <h6 className="font-weight-bold text-dark mb-4 d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center gap-2">
                <i className="fa-solid fa-bullhorn text-warning"></i>
                Dernières Annonces
              </div>
            </h6>
            <div className="d-flex flex-column gap-3 overflow-y-auto" style={{ maxHeight: "300px" }}>
              {announcements.length === 0 ? (
                <div className="text-center py-5">
                  <i className="fa-solid fa-comment-slash text-light fa-3x mb-2"></i>
                  <p className="text-secondary small">Aucune annonce récente.</p>
                </div>
              ) : (
                announcements.slice(0, 3).map((ann) => (
                  <div key={ann.id} className="p-3 bg-light rounded-4 border-start border-4 border-warning">
                    <div className="d-flex justify-content-between align-items-start mb-1">
                      <h6 className="small font-weight-bold text-dark mb-0">{ann.title}</h6>
                      <span className="text-xxs text-secondary">{new Date(ann.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-xxs text-secondary mb-0 line-clamp-1">{ann.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Taux de participation par zone */}
        <div className={`col-lg-6 order-3 order-md-3 ${mobileChartTab !== 'participation' ? 'd-none d-md-block' : ''}`}>
          <div className="card border-0 shadow-sm p-3 p-md-4 bg-white h-100" style={{ borderRadius: "20px" }}>
            <h6 className="font-weight-bold text-dark mb-4 d-flex align-items-center gap-2">
              <i className="fa-solid fa-chart-pie text-indigo"></i>
              Taux de Participation (%)
            </h6>
            <div style={{ height: "240px", width: "100%" }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dataByZone} margin={{ left: -20, right: 0, top: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontWeight: 'bold' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} domain={[0, 100]} />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="participation" name="Taux (%)" radius={[8, 8, 0, 0]} barSize={40} fill="#6366F1" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Activités récentes par département */}
        <div className={`col-lg-6 order-4 order-md-4 ${mobileChartTab !== 'activities' ? 'd-none d-md-block' : ''}`}>
          <div className="card border-0 shadow-sm p-3 p-md-4 bg-white h-100" style={{ borderRadius: "20px" }}>
            <h6 className="font-weight-bold text-dark mb-4 d-flex align-items-center gap-2">
              <i className="fa-solid fa-chart-area text-emerald"></i>
              Activités Récentes
            </h6>
            <div style={{ height: "240px", width: "100%" }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dataByZone} margin={{ left: -20, right: 0, top: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorActivities" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontWeight: 'bold' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} allowDecimals={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Area type="monotone" dataKey="activities" name="Nb d'activités" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#colorActivities)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Weather Widget Integrated */}
      <WeatherWidget />
    </div>
  );
}
