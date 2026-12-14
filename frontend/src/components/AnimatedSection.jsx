import { motion, useReducedMotion } from 'framer-motion';

export default function AnimatedSection({
	children,
	className = '',
	delay = 0,
}) {
	const prefersReducedMotion = useReducedMotion();

	return (
		<motion.div
			className={className}
			initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
			whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
			viewport={{ once: true, amount: 0.2 }}
			transition={{ duration: 0.6, ease: 'easeOut', delay }}
		>
			{children}
		</motion.div>
	);
}
