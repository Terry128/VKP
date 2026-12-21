'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class OptimizationTask extends Model {
    static associate(models) {
      // Связей с другими таблицами нет, т.к. данные хранятся в JSONB
    }
  }

  OptimizationTask.init({
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    project_name: {
      type: DataTypes.STRING(200),
      allowNull: false
    },
    tasks_json: {
      type: DataTypes.JSONB,
      allowNull: false
    },
    developers_json: {
      type: DataTypes.JSONB,
      allowNull: false
    },
    result_json: {
      type: DataTypes.JSONB,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'OptimizationTask',
    tableName: 'optimization_tasks',
    timestamps: true
  });

  return OptimizationTask;
};