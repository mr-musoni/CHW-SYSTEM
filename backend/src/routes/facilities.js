const express = require('express');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET ALL FACILITIES
router.get('/', authenticateToken, async (req, res) => {
  try {
    console.log('Fetching all facilities...');
    
    const result = await db.query(
      `SELECT 
        facility_id, 
        name, 
        type, 
        district, 
        phone, 
        address,
        latitude,
        longitude
      FROM facilities 
      ORDER BY district, name`
    );

    console.log('Found facilities:', result.rows.length);

    res.json({
      success: true,
      facilities: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching facilities:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch facilities',
      error: error.message
    });
  }
});

// GET DISTRICTS LIST
router.get('/districts/list', authenticateToken, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT DISTINCT district 
       FROM facilities 
       WHERE district IS NOT NULL AND district != ''
       ORDER BY district`
    );

    const districts = result.rows.map(row => row.district);

    res.json({
      success: true,
      districts: districts,
      count: districts.length
    });
  } catch (error) {
    console.error('Error fetching districts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch districts'
    });
  }
});

// GET FACILITIES BY DISTRICT
router.get('/by-district/:district', authenticateToken, async (req, res) => {
  try {
    const { district } = req.params;

    const result = await db.query(
      `SELECT 
        facility_id, 
        name, 
        type, 
        district, 
        phone, 
        address
      FROM facilities 
      WHERE LOWER(district) = LOWER($1)
      ORDER BY name`,
      [district]
    );

    res.json({
      success: true,
      facilities: result.rows,
      count: result.rows.length,
      district: district
    });
  } catch (error) {
    console.error('Error fetching facilities by district:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch facilities'
    });
  }
});

// GET SINGLE FACILITY
router.get('/:facilityId', authenticateToken, async (req, res) => {
  try {
    const { facilityId } = req.params;

    const result = await db.query(
      `SELECT 
        facility_id, 
        name, 
        type, 
        district, 
        phone, 
        address
      FROM facilities 
      WHERE facility_id = $1`,
      [facilityId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }

    res.json({
      success: true,
      facility: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching facility:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch facility'
    });
  }
});

module.exports = router;