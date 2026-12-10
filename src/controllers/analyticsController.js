const supabase = require('../config/supabase');
const { success } = require('../utils/response');

/** Admin dashboard summary */
const getDashboardStats = async (req, res, next) => {
  try {
    // Total users
    const { count: totalUsers } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'learner');

    // Active users (had an active session in last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { count: activeUsers } = await supabase
      .from('user_sessions')
      .select('user_id', { count: 'exact', head: true })
      .gte('last_seen_at', sevenDaysAgo)
      .eq('is_active', true);

    // Total courses
    const { count: totalCourses } = await supabase
      .from('courses')
      .select('*', { count: 'exact', head: true });

    // Enrollments per course
    const { data: enrollmentsPerCourse } = await supabase
      .from('course_enrollments')
      .select('course_id, courses(title)', { count: 'exact' })
      .eq('is_active', true);

    // Count by course_id
    const enrollmentMap = {};
    enrollmentsPerCourse?.forEach(({ course_id, courses }) => {
      if (!enrollmentMap[course_id]) {
        enrollmentMap[course_id] = { course_id, title: courses?.title, count: 0 };
      }
      enrollmentMap[course_id].count += 1;
    });

    // Total materials
    const { count: totalMaterials } = await supabase
      .from('course_materials')
      .select('*', { count: 'exact', head: true });

    return success(res, {
      totalUsers,
      activeUsers,
      totalCourses,
      totalMaterials,
      enrollmentsPerCourse: Object.values(enrollmentMap),
    });
  } catch (err) {
    next(err);
  }
};

/** Recent activity log */
const getAuditLog = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    const { data, error } = await supabase
      .from('audit_log')
      .select(`
        id, action, target_type, target_id, metadata, created_at,
        profiles!audit_log_actor_id_fkey(email, full_name)
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return success(res, { log: data });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboardStats, getAuditLog };
