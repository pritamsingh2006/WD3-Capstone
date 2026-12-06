import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ }, // e.g. 2026-12
    category: { type: String, required: true, trim: true },
    limit: { type: Number, required: true, min: [1, 'Limit must be at least 1'] },
  },
  { timestamps: true }
);

budgetSchema.index({ user: 1, month: 1, category: 1 }, { unique: true });

export default mongoose.models.Budget || mongoose.model('Budget', budgetSchema);
