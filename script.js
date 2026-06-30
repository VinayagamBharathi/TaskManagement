let taskChart;

const api = "https://eswh199ddd.execute-api.ap-south-1.amazonaws.com/prod";

let currentFilter = "all";

// Load Tasks
async function getTasks() {

    const response = await fetch(api + "/tasks?t=" + new Date().getTime());

    const data = await response.json();

    const sortOption = document.getElementById("sortOption").value;

if(sortOption=="name"){

    data.sort((a,b)=>
        a.taskName.localeCompare(b.taskName)
    );

}

else if(sortOption=="priority"){

    const order = {
        "High":1,
        "Medium":2,
        "Low":3
    };

    data.sort((a,b)=>
        (order[a.priority]||4) -
        (order[b.priority]||4)
    );

}

else if(sortOption=="date"){

    data.sort((a,b)=>{

        if(!a.dueDate) return 1;
        if(!b.dueDate) return -1;

        return new Date(a.dueDate) - new Date(b.dueDate);

    });

}

    // Dashboard
    const total = data.length;

    const completed = data.filter(task => task.completed).length;

    const pending = total - completed;
    let percent = 0;

if(total > 0){
    percent = Math.round((completed / total) * 100);
}

document.getElementById("progressBar").style.width = percent + "%";
document.getElementById("progressBar").innerText = percent + "%";

    document.getElementById("totalTasks").innerText = total;

    document.getElementById("completedTasks").innerText = completed;

    document.getElementById("pendingTasks").innerText = pending;

    // Create Dashboard Chart

if(taskChart){
    taskChart.destroy();
}

const ctx = document.getElementById("taskChart");

taskChart = new Chart(ctx,{

    type:"doughnut",

    data:{
        labels:["Completed","Pending"],

        datasets:[{

            data:[completed,pending],

            backgroundColor:[
                "#4CAF50",
                "#FF9800"
            ]

        }]

    },

    options:{
        responsive:true,
        plugins:{
            legend:{
                position:"bottom"
            }
        }
    }

});

    const list = document.getElementById("taskList");
    
    list.innerHTML = "";

    data.forEach(task => {

        if(currentFilter=="completed" && !task.completed)
           return;

        if(currentFilter=="pending" && task.completed)
           return;

        const li = document.createElement("div");

        li.className = "card mb-3 shadow";

        let priorityColor = "";

        if (task.priority == "High")
           priorityColor = "high";
        else if (task.priority == "Medium")
           priorityColor = "medium";
        else if (task.priority == "Low")
            priorityColor = "low";
        else
            priorityColor = "notset";

        li.innerHTML = `
<div class="card-body">

<input
type="checkbox"
${task.completed ? "checked" : ""}
onchange="toggleTask('${task.TaskId}', this.checked)">

<h5 class="d-inline ms-2 ${task.completed ? 'completed-task' : ''}">
    ${task.taskName}
</h5>

<br><br>

<span class="${priorityColor}">
${task.priority || "Not Set"}
</span>

<span class="ms-3">
Due Date: ${task.dueDate || "No"}
</span>

<div class="mt-3">

<button
class="btn btn-warning btn-sm"
onclick="editTask('${task.TaskId}','${task.taskName}')">

Edit

</button>

<button
class="btn btn-danger btn-sm ms-2"
onclick="deleteTask('${task.TaskId}')">

Delete

</button>

</div>

</div>
`;

        list.appendChild(li);

    });
}

//darkMode
function darkMode() {

    document.body.classList.toggle("dark");

}

function showToast(message, color = "#4CAF50") {

    const toast = document.createElement("div");

    toast.className = "toast";

    toast.style.background = color;

    toast.innerText = message;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);

}

// Add Task
async function addTask() {

    const taskName = document.getElementById("taskName").value;
    
    const priority = document.getElementById("priority").value;

    const dueDate = document.getElementById("dueDate").value;

    if(taskName==""){
        alert("Enter Task");
        return;
    }

    await fetch(api + "/tasks",{

        method:"POST",

        headers:{
            "Content-Type":"application/json"
        },

       
        body: JSON.stringify({
          taskName: taskName,
          priority: priority,
          dueDate: dueDate
        })

    });

    showToast("Task added Successfully","#4CAF50");
    document.getElementById("taskName").value="";
    document.getElementById("dueDate").value = "";

    getTasks();

}

//Toggle Task
async function toggleTask(taskId, completed) {

    const response = await fetch(api + "/tasks/" + taskId, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            completed: completed
        })
    });

    console.log(await response.text());

    alert("Updated Successfully");

    await getTasks();

}

// Delete Task
async function deleteTask(taskId){

    if(!confirm("Delete this task?"))
        return;

    const response = await fetch(api + "/tasks/" + taskId,{
        method:"DELETE"
    });
    showToast("Task Deleted Successfully", "#f44336");

    if(response.ok){
        await getTasks();
    }else{
        alert("Delete failed");
    }

}

// Edit Task
async function editTask(taskId, oldTask){

    const newTask = prompt("Edit Task", oldTask);

    if(newTask==null || newTask=="")
        return;

    await fetch(api + "/tasks/" + taskId,{

        method:"PUT",

        headers:{
            "Content-Type":"application/json"
        },

        body:JSON.stringify({

            taskName:newTask

        })

    });
    showToast("Task Updated Successfully", "#2196F3");

    getTasks();

}

getTasks();

//search tasks
function searchTask() {

    const search = document.getElementById("searchTask").value.toLowerCase();

    const tasks = document.querySelectorAll("#taskList .card");

    tasks.forEach(task => {

        if(task.innerText.toLowerCase().includes(search)){
            task.style.display = "";
        }else{
            task.style.display = "none";
        }

    });

}

function filterTasks(filter){

    currentFilter = filter;

    getTasks();

}

async function exportPDF() {

    const response = await fetch(api + "/tasks");
    const tasks = await response.json();

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text("Task Management Report", 20, 20);

    let y = 40;

    tasks.forEach((task, index) => {

        doc.setFontSize(12);

        doc.text(
            `${index + 1}. ${task.taskName}`,
            20,
            y
        );

        y += 8;

        doc.text(
            `Priority: ${task.priority || "Not Set"}`,
            30,
            y
        );

        y += 8;

        doc.text(
            `Due Date: ${task.dueDate || "No Due Date"}`,
            30,
            y
        );

        y += 8;

        doc.text(
            `Completed: ${task.completed ? "Yes" : "No"}`,
            30,
            y
        );

        y += 15;

        if (y > 270) {
            doc.addPage();
            y = 20;
        }

    });

    doc.save("Task_Report.pdf");

}

async function exportCSV() {

    const response = await fetch(api + "/tasks");
    const tasks = await response.json();

    let csv = "Task Name,Priority,Due Date,Completed\n";

    tasks.forEach(task => {

        csv += `"${task.taskName}",`;
        csv += `"${task.priority || "Not Set"}",`;
        csv += `"${task.dueDate || "No Due Date"}",`;
        csv += `"${task.completed ? "Yes" : "No"}"\n`;

    });

    const blob = new Blob([csv], {
        type: "text/csv"
    });

    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");

    a.href = url;

    a.download = "Task_Report.csv";

    a.click();

    window.URL.revokeObjectURL(url);

}