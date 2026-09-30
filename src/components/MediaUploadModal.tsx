import React, { useState } from 'react';
import { Player, MediaItem } from '../types';
import { db } from '../services/db';
import { X, Video, Image, Sparkles } from 'lucide-react';

interface MediaUploadModalProps {
  players: Player[];
  preSelectedPlayerId?: string;
  onClose: () => void;
}

export const MediaUploadModal: React.FC<MediaUploadModalProps> = ({
  players,
  preSelectedPlayerId,
  onClose,
}) => {
  const [playerId, setPlayerId] = useState(preSelectedPlayerId || players[0]?.id || '');
  const [title, setTitle] = useState('Front Leg Brace & Arm Slot Analysis');
  const [category, setCategory] = useState<'Batting' | 'Bowling' | 'Fielding' | 'Wicketkeeping'>('Bowling');
  const [url, setUrl] = useState(
    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80'
  );
  const [coachNotes, setCoachNotes] = useState(
    'Release point is 12 degrees too low; front knee flexion measured at 28 degrees. Needs wall brace drill.'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const item: Omit<MediaItem, 'id'> = {
      playerId,
      mediaType: 'video',
      title,
      url,
      category,
      date: new Date().toISOString().split('T')[0],
      coachNotes,
    };

    db.addMedia(item);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-4 my-6 max-h-[92vh] flex flex-col text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-black text-white">Upload Biomechanical Video / Photo Clip</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 space-y-3.5 my-3 flex-1">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Player</label>
              <select
                value={playerId}
                onChange={(e) => setPlayerId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.primaryRole})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">Skill Discipline</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Bowling">Bowling Action</option>
                <option value="Batting">Batting Technique</option>
                <option value="Fielding">Fielding & Diving</option>
                <option value="Wicketkeeping">Wicketkeeping Stance & Take</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Clip Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Media / Video URL</label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Coach Biomechanical Observations</label>
            <textarea
              rows={3}
              value={coachNotes}
              onChange={(e) => setCoachNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-medium hover:bg-slate-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-lg shadow-emerald-950"
            >
              Save Media Analysis
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
