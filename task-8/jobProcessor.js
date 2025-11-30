

const jobQueue = [];
let isProcessing = false;

const processJob = (job) => new Promise(resolve => {
    const delay = Math.random() * 5000 + 1000; 
    setTimeout(() => {
        console.log(`[Job Processor] ✅ Finished job ${job.id}: ${job.name} after ${delay.toFixed(0)}ms (User: ${job.user})`);
        resolve(job.id);
    }, delay);
});

// Worker function to process jobs 
async function processJobQueue() {
    if (isProcessing || jobQueue.length === 0) {
        return;
    }

    isProcessing = true;
    const currentJob = jobQueue.shift();
    console.log(`[Job Processor] 🛠️ Starting job ${currentJob.id}: ${currentJob.name}. Remaining: ${jobQueue.length}`);
    
    await processJob(currentJob);

    isProcessing = false;
    
    if (jobQueue.length > 0) {
        processJobQueue();
    }
}


function addJob(job) {
    jobQueue.push(job);
    processJobQueue();
    return jobQueue.length;
}

module.exports = {
    addJob,
    getQueueSize: () => jobQueue.length
};