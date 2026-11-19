delete from public.departments
where department_name = 'ไม่ระบุภาควิชา'
   or (department_name = 'อื่น ๆ' and faculty_name = 'อื่น ๆ');
